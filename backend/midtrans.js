/**
 * midtrans.js — Helper integrasi Midtrans Snap & Status API (tanpa dependensi eksternal)
 * Menggunakan environment variables dari backend/.env atau process.env
 */

const fs     = require('fs');
const path   = require('path');
const crypto = require('crypto');

// Muat backend/.env jika ada (tanpa menimpa env yang sudah diset platform hosting)
function loadEnvFile() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim();
      const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  } catch {
    // abaikan jika gagal membaca .env
  }
}

loadEnvFile();

function getMidtransConfig() {
  const serverKey    = process.env.MIDTRANS_SERVER_KEY || '';
  const signatureKey = process.env.MIDTRANS_SIGNATURE_KEY || '';
  const clientKey    = process.env.MIDTRANS_CLIENT_KEY || '';
  const isProduction = process.env.MIDTRANS_IS_PRODUCTION !== undefined
    ? process.env.MIDTRANS_IS_PRODUCTION === 'true'
    : Boolean(serverKey && !serverKey.startsWith('SB-'));

  const snapBaseUrl = isProduction
    ? 'https://app.midtrans.com'
    : 'https://app.sandbox.midtrans.com';
  const apiBaseUrl = isProduction
    ? 'https://api.midtrans.com'
    : 'https://api.sandbox.midtrans.com';

  return {
    serverKey,
    signatureKey,
    clientKey,
    isProduction,
    snapBaseUrl,
    apiBaseUrl,
    snapJsUrl: `${snapBaseUrl}/snap/snap.js`,
    isConfigured: Boolean(serverKey && clientKey),
  };
}

function buildBasicAuth(serverKey) {
  return 'Basic ' + Buffer.from(`${serverKey}:`).toString('base64');
}

/**
 * Buat transaksi Snap Midtrans untuk suatu pesanan
 */
async function createSnapTransaction(order) {
  const cfg = getMidtransConfig();
  if (!cfg.isConfigured) {
    throw new Error('Konfigurasi Midtrans (MIDTRANS_SERVER_KEY / MIDTRANS_CLIENT_KEY) belum diisi di server.');
  }

  const grossAmount = Math.round(Number(order.total) || 0);
  if (grossAmount <= 0) {
    throw new Error('Total pembayaran harus lebih dari Rp 0 untuk memproses pembayaran Midtrans.');
  }

  // Gunakan order_id unik tiap percobaan Snap agar tidak bentrok "order_id has already been taken"
  const suffix = Date.now().toString().slice(-6);
  const midtransOrderId = `${order.id}-${suffix}`;

  // Susun item_details dan pastikan totalnya persis sama dengan gross_amount
  let itemDetails = (order.items || []).map((it, idx) => ({
    id:       String(it.productId || `item-${idx + 1}`).slice(0, 50),
    price:    Math.round(Number(it.unitPriceSnapshot) || 0),
    quantity: Math.max(1, Math.round(Number(it.quantity) || 1)),
    name:     String(it.productNameSnapshot || 'Buket Bunga').slice(0, 50),
  })).filter((it) => it.price > 0);

  const itemsSum = itemDetails.reduce((sum, it) => sum + it.price * it.quantity, 0);
  if (itemDetails.length === 0) {
    itemDetails = [{
      id:       String(order.id).slice(0, 50),
      price:    grossAmount,
      quantity: 1,
      name:     `Pesanan Custom Buket ${order.id}`.slice(0, 50),
    }];
  } else if (itemsSum !== grossAmount) {
    const diff = grossAmount - itemsSum;
    itemDetails.push({
      id:       'custom-adj',
      price:    diff,
      quantity: 1,
      name:     'Penyesuaian Custom Buket (Konsultasi Admin)',
    });
  }

  const payload = {
    transaction_details: {
      order_id:     midtransOrderId,
      gross_amount: grossAmount,
    },
    item_details: itemDetails,
    customer_details: {
      first_name: String(order.customerName || 'Pelanggan').slice(0, 50),
      phone:      String(order.phone || '').slice(0, 20),
      billing_address: {
        first_name: String(order.customerName || 'Pelanggan').slice(0, 50),
        phone:      String(order.phone || '').slice(0, 20),
        address:    String(order.address || '-').slice(0, 200),
      },
      shipping_address: {
        first_name: String(order.customerName || 'Pelanggan').slice(0, 50),
        phone:      String(order.phone || '').slice(0, 20),
        address:    String(order.address || '-').slice(0, 200),
      },
    },
  };

  const res = await fetch(`${cfg.snapBaseUrl}/snap/v1/transactions`, {
    method: 'POST',
    headers: {
      'Accept':        'application/json',
      'Content-Type':  'application/json',
      'Authorization': buildBasicAuth(cfg.serverKey),
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok) {
    const errMsg = Array.isArray(data.error_messages)
      ? data.error_messages.join(', ')
      : data.status_message || 'Gagal membuat transaksi Midtrans.';
    throw new Error(errMsg);
  }

  return {
    token:           data.token,
    redirectUrl:     data.redirect_url,
    midtransOrderId,
    clientKey:       cfg.clientKey,
    snapJsUrl:       cfg.snapJsUrl,
    isProduction:    cfg.isProduction,
  };
}

/**
 * Cek status transaksi langsung ke Midtrans API
 */
async function getTransactionStatus(midtransOrderId) {
  const cfg = getMidtransConfig();
  if (!cfg.isConfigured) {
    throw new Error('Konfigurasi Midtrans belum lengkap.');
  }

  const res = await fetch(`${cfg.apiBaseUrl}/v2/${encodeURIComponent(midtransOrderId)}/status`, {
    method: 'GET',
    headers: {
      'Accept':        'application/json',
      'Authorization': buildBasicAuth(cfg.serverKey),
    },
  });

  const data = await res.json();
  if (!res.ok && res.status !== 404) {
    throw new Error(data.status_message || 'Gagal memeriksa status Midtrans.');
  }
  return data;
}

/**
 * Verifikasi SHA-512 signature webhook Midtrans
 */
function verifyNotificationSignature({ order_id, status_code, gross_amount, signature_key }) {
  const cfg = getMidtransConfig();
  if (!signature_key) return false;
  const raw = `${order_id || ''}${status_code || ''}${gross_amount || ''}`;
  const candidates = [cfg.serverKey, cfg.signatureKey].filter(Boolean);
  return candidates.some((secret) => {
    const expected = crypto.createHash('sha512').update(raw + secret).digest('hex');
    return expected === signature_key;
  });
}

/**
 * Konversi transaction_status Midtrans ke status pembayaran aplikasi
 */
function mapMidtransStatus(transactionStatus, fraudStatus) {
  if (transactionStatus === 'capture') {
    return fraudStatus === 'challenge' ? 'Menunggu Pembayaran' : 'Sudah Dibayar';
  }
  if (transactionStatus === 'settlement') {
    return 'Sudah Dibayar';
  }
  if (transactionStatus === 'pending') {
    return 'Menunggu Pembayaran';
  }
  if (['deny', 'cancel', 'expire', 'failure'].includes(transactionStatus)) {
    return 'Gagal / Kedaluwarsa';
  }
  return 'Belum Dibayar';
}

module.exports = {
  getMidtransConfig,
  createSnapTransaction,
  getTransactionStatus,
  verifyNotificationSignature,
  mapMidtransStatus,
};

/**
 * whatsapp.js — Helper WhatsApp Business Cloud API Resmi (Meta)
 *
 * - Validasi & normalisasi nomor WhatsApp Indonesia (08... / +628... -> 628...)
 * - Format pesan otomatis berisi nama pelanggan, kode pesanan, nama produk, dan status terbaru
 * - Mengirim pesan nyata melalui Meta Graph API (tanpa simulasi palsu)
 * - Menyimpan API token & Phone Number ID di backend/.env
 */

const fs   = require('fs');
const path = require('path');
const db   = require('./db');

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
    // abaikan
  }
}

loadEnvFile();

function getWhatsAppConfig() {
  const provider        = process.env.WA_PROVIDER || 'meta_cloud';
  const storeNumber     = (process.env.STORE_WHATSAPP_NUMBER || '6281290264289').replace(/\D/g, '');
  const cloudToken      = process.env.WA_CLOUD_TOKEN || '';
  const phoneNumberId   = process.env.WA_PHONE_NUMBER_ID || '';
  const graphVersion    = process.env.WA_GRAPH_VERSION || 'v21.0';
  const templateOrder   = process.env.WA_TEMPLATE_ORDER || '';
  const templateStatus  = process.env.WA_TEMPLATE_STATUS || '';
  const templateLang    = process.env.WA_TEMPLATE_LANG || 'id';

  return {
    provider,
    storeNumber,
    cloudToken,
    phoneNumberId,
    graphVersion,
    templateOrder,
    templateStatus,
    templateLang,
    isConfigured: Boolean(cloudToken && phoneNumberId),
  };
}

/**
 * Validasi & normalisasi nomor WhatsApp Indonesia ke format 628xxxxxxxxx
 */
function normalizeWhatsAppPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) {
    return { valid: false, formatted: '', error: 'Nomor WhatsApp pelanggan wajib diisi.' };
  }

  let normalized = digits;
  if (normalized.startsWith('0')) {
    normalized = '62' + normalized.slice(1);
  } else if (normalized.startsWith('8')) {
    normalized = '62' + normalized;
  }

  if (!normalized.startsWith('628')) {
    return {
      valid: false,
      formatted: normalized,
      error: 'Nomor WhatsApp harus diawali 08 atau 628 (contoh: 081290264289 / 6281290264289).',
    };
  }

  if (normalized.length < 11 || normalized.length > 15) {
    return {
      valid: false,
      formatted: normalized,
      error: 'Nomor WhatsApp harus terdiri dari 10–14 digit (format Indonesia 08.../628...).',
    };
  }

  return { valid: true, formatted: normalized, error: null };
}

function formatRupiahText(amount) {
  return 'Rp ' + Math.round(Number(amount) || 0).toLocaleString('id-ID');
}

function formatProductSummary(order) {
  const items = Array.isArray(order?.items) ? order.items : [];
  if (items.length === 0) return 'Buket Bunga RIBINKKOCH';
  return items
    .map((it) => `${it.productNameSnapshot || 'Buket Bunga'} (${it.quantity || 1}x)`)
    .join(', ');
}

function buildOrderMessage(order, triggerEvent = 'created') {
  const productList = formatProductSummary(order);
  const totalText = order.total > 0
    ? formatRupiahText(order.total)
    : 'Menunggu Konsultasi Admin';
  const channelLabel = order.paymentChannel === 'whatsapp'
    ? 'WhatsApp Gateway'
    : 'Midtrans Payment Gateway';

  if (triggerEvent === 'created') {
    return [
      `Halo *${order.customerName}* 🌸`,
      `Terima kasih telah memesan di *RIBINKKOCH*!`,
      ``,
      `📋 *Rincian Pesanan Anda:*`,
      `• No. Pesanan: *${order.id}*`,
      `• Produk: ${productList}`,
      `• Total: *${totalText}*`,
      `• Jalur Pembayaran: ${channelLabel}`,
      `• Status Terbaru: *${order.status}*`,
      ``,
      order.paymentChannel === 'whatsapp'
        ? `Silakan balas pesan ini untuk konfirmasi pembayaran dengan Admin kami.`
        : `Anda dapat memantau status pesanan atau melakukan pembayaran melalui website kami.`,
    ].join('\n');
  }

  const statusEmoji = {
    'Diproses':   '✂️',
    'Selesai':    '🌸',
    'Dibatalkan': '🚫',
  }[order.status] || '📦';

  const statusNote = {
    'Diproses':   'Buket Anda sedang dirangkai oleh florist kami. Mohon ditunggu ya!',
    'Selesai':    'Pesanan Anda telah selesai dan siap dikirim/diterima. Terima kasih telah berbelanja di RIBINKKOCH!',
    'Dibatalkan': 'Pesanan Anda telah dibatalkan. Hubungi Admin jika Anda membutuhkan bantuan lebih lanjut.',
  }[order.status] || 'Status pesanan Anda telah diperbarui.';

  return [
    `Halo *${order.customerName}* 🌸`,
    `Ada pembaruan status untuk pesanan Anda di *RIBINKKOCH*:`,
    ``,
    `• No. Pesanan: *${order.id}*`,
    `• Produk: ${productList}`,
    `• Status Terbaru: ${statusEmoji} *${order.status}*`,
    order.total > 0 ? `• Total: *${totalText}*` : null,
    order.adminNote ? `• Catatan Admin: _${order.adminNote}_` : null,
    ``,
    statusNote,
  ].filter(Boolean).join('\n');
}

function appendWaLog(entry) {
  try {
    const logs = db.getWaLogs();
    logs.unshift({
      id: `WA-${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...entry,
    });
    db.saveWaLogs(logs.slice(0, 100));
  } catch {
    // abaikan
  }
}

/**
 * Kirim pesan nyata via WhatsApp Business Cloud API Resmi (Meta)
 */
async function sendViaMetaCloudApi({ to, message, templateName, templateParams = [] }) {
  const cfg = getWhatsAppConfig();
  if (!cfg.isConfigured) {
    return {
      success: false,
      provider: 'meta_cloud',
      target: to,
      error: 'Konfigurasi Meta WhatsApp Cloud API (WA_CLOUD_TOKEN / WA_PHONE_NUMBER_ID) belum diisi di backend/.env.',
    };
  }

  const url = `https://graph.facebook.com/${cfg.graphVersion}/${cfg.phoneNumberId}/messages`;
  const payload = templateName
    ? {
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: templateName,
          language: { code: cfg.templateLang },
          ...(templateParams.length > 0
            ? {
                components: [
                  {
                    type: 'body',
                    parameters: templateParams.map((val) => ({ type: 'text', text: String(val) })),
                  },
                ],
              }
            : {}),
        },
      }
    : {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        text: { preview_url: false, body: message },
      };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${cfg.cloudToken}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      const apiErr = data?.error?.message || `Meta Cloud API HTTP ${res.status}`;
      return {
        success: false,
        provider: 'meta_cloud',
        target: to,
        error: apiErr,
      };
    }

    return {
      success: true,
      provider: 'meta_cloud',
      target: to,
      messageId: data?.messages?.[0]?.id || null,
      message: `Notifikasi WhatsApp berhasil dikirim ke +${to}.`,
    };
  } catch (err) {
    return {
      success: false,
      provider: 'meta_cloud',
      target: to,
      error: err.message || 'Gagal menghubungi server Meta WhatsApp Cloud API.',
    };
  }
}

async function sendOrderNotification(order, triggerEvent = 'created') {
  const cfg   = getWhatsAppConfig();
  const check = normalizeWhatsAppPhone(order?.phone);
  if (!check.valid) {
    const result = {
      success: false,
      provider: cfg.provider,
      target: order?.phone || '',
      orderId: order?.id || null,
      triggerEvent,
      error: check.error,
    };
    appendWaLog(result);
    return result;
  }

  const textMessage  = buildOrderMessage(order, triggerEvent);
  const templateName = triggerEvent === 'created' ? cfg.templateOrder : cfg.templateStatus;
  const templateParams = [
    order.customerName,
    order.id,
    formatProductSummary(order),
    order.status,
  ];

  const sendRes = await sendViaMetaCloudApi({
    to: check.formatted,
    message: textMessage,
    templateName,
    templateParams,
  });

  const logEntry = {
    ...sendRes,
    orderId: order.id,
    customerName: order.customerName,
    statusSnapshot: order.status,
    triggerEvent,
  };
  appendWaLog(logEntry);
  return logEntry;
}

module.exports = {
  getWhatsAppConfig,
  normalizeWhatsAppPhone,
  buildOrderMessage,
  sendOrderNotification,
};

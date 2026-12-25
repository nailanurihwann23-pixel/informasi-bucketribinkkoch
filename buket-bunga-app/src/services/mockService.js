/**
 * mockService.js — Service layer (Backend REST API + Fallback Statis untuk Vercel)
 *
 * - Jika backend Express aktif (lokal via proxy /api atau VITE_API_URL),
 *   semua operasi langsung memanggil REST API backend.
 * - Jika di-deploy statis (mis. Vercel tanpa backend Render), otomatis memuat
 *   data awal dari /data/*.json di folder public/ dan menyimpan perubahan di localStorage.
 *
 * Sistem Informasi Buket Bunga
 */

const ENV_API_URL = import.meta.env.VITE_API_URL;
const BASE_URL = ENV_API_URL || '/api';

export const ORDER_STATUS = {
  PENDING:    'Menunggu Konfirmasi',
  PROCESSING: 'Diproses',
  DONE:       'Selesai',
  CANCELLED:  'Dibatalkan',
};

export const USER_ROLES = {
  ADMIN:    'admin',
  CUSTOMER: 'customer',
};

// ── Deteksi mode Backend vs Statis ────────────────────────

let modePromise = null;

async function shouldUseStaticMode() {
  if (ENV_API_URL) return false;
  if (!modePromise) {
    modePromise = (async () => {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2000);
        const res = await fetch(`${BASE_URL}/health`, { signal: controller.signal });
        clearTimeout(timeout);
        const ct = res.headers.get('content-type') || '';
        return !(res.ok && ct.includes('application/json'));
      } catch {
        return true;
      }
    })();
  }
  return modePromise;
}

// ── Penyimpanan Statis + localStorage ─────────────────────

const STORAGE_KEYS = {
  products: 'ribinkkoch_static_products_v1',
  orders:   'ribinkkoch_static_orders_v1',
  users:    'ribinkkoch_static_users_v1',
};

const memoryCache = {
  products: null,
  orders:   null,
  users:    null,
};

async function loadCollection(name) {
  if (memoryCache[name]) return memoryCache[name];

  try {
    const saved = localStorage.getItem(STORAGE_KEYS[name]);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        memoryCache[name] = parsed;
        return parsed;
      }
    }
  } catch {
    // abaikan jika localStorage tidak tersedia
  }

  const res = await fetch(`/data/${name}.json`);
  if (!res.ok) throw new Error(`Gagal memuat data statis ${name}.`);
  const data = await res.json();
  memoryCache[name] = Array.isArray(data) ? data : [];
  saveCollection(name, memoryCache[name]);
  return memoryCache[name];
}

function saveCollection(name, list) {
  memoryCache[name] = list;
  try {
    localStorage.setItem(STORAGE_KEYS[name], JSON.stringify(list));
  } catch {
    // tetap tersimpan di memoryCache jika kuota localStorage penuh
  }
}

function safeUser(user) {
  const { password: _p, ...safe } = user;
  return safe;
}

// ── Helper fetch Backend ──────────────────────────────────

async function apiFetch(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    throw new Error('Server API tidak merespons format JSON.');
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan pada server.');
  return data;
}

// ════════════════════════════════════════════════════════════
// PRODUK
// ════════════════════════════════════════════════════════════

export async function getProducts() {
  if (await shouldUseStaticMode()) {
    return loadCollection('products');
  }
  return apiFetch('/products');
}

export async function getProductById(id) {
  if (await shouldUseStaticMode()) {
    const products = await loadCollection('products');
    const product = products.find((p) => p.id === id);
    if (!product) throw new Error(`Produk "${id}" tidak ditemukan.`);
    return product;
  }
  return apiFetch(`/products/${id}`);
}

export async function createProduct(data) {
  if (await shouldUseStaticMode()) {
    if (!data?.name) throw new Error('Nama produk wajib diisi.');
    const products = [...(await loadCollection('products'))];
    const now = new Date().toISOString();
    const newProduct = {
      id:          `prod-${Date.now()}`,
      name:        data.name,
      description: data.description || '',
      price:       Number(data.price) || 0,
      stock:       Number(data.stock) || 0,
      category:    data.category || 'Umum',
      image:       data.image || null,
      createdAt:   now,
      updatedAt:   now,
    };
    products.push(newProduct);
    saveCollection('products', products);
    return newProduct;
  }
  return apiFetch('/products', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateProduct(id, data) {
  if (await shouldUseStaticMode()) {
    const products = [...(await loadCollection('products'))];
    const idx = products.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error(`Produk "${id}" tidak ditemukan.`);
    products[idx] = {
      ...products[idx],
      ...data,
      id:        products[idx].id,
      updatedAt: new Date().toISOString(),
    };
    saveCollection('products', products);
    return products[idx];
  }
  return apiFetch(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function deleteProduct(id) {
  if (await shouldUseStaticMode()) {
    const products = [...(await loadCollection('products'))];
    const idx = products.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error(`Produk "${id}" tidak ditemukan.`);
    products.splice(idx, 1);
    saveCollection('products', products);
    return { success: true };
  }
  return apiFetch(`/products/${id}`, { method: 'DELETE' });
}

export async function updateStock(id, stock) {
  return updateProduct(id, { stock });
}

export async function getCategories() {
  if (await shouldUseStaticMode()) {
    const products = await loadCollection('products');
    return [...new Set(products.map((p) => p.category).filter(Boolean))];
  }
  return apiFetch('/products/categories');
}

// ════════════════════════════════════════════════════════════
// PESANAN
// ════════════════════════════════════════════════════════════

export async function getOrders() {
  if (await shouldUseStaticMode()) {
    const orders = await loadCollection('orders');
    return orders.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  return apiFetch('/orders');
}

export async function getOrderById(id) {
  if (await shouldUseStaticMode()) {
    const orders = await loadCollection('orders');
    const order = orders.find((o) => o.id === id);
    if (!order) throw new Error(`Pesanan "${id}" tidak ditemukan.`);
    return order;
  }
  return apiFetch(`/orders/${id}`);
}

export async function createOrder(data) {
  if (await shouldUseStaticMode()) {
    const { customerName, phone, address, note, items, userId, needsConsultation } = data || {};
    if (!customerName || !phone || !items?.length) {
      throw new Error('customerName, phone, dan items wajib diisi.');
    }
    const orders = [...(await loadCollection('orders'))];
    const total = items.reduce((s, i) => s + (i.subtotal || i.unitPriceSnapshot * i.quantity), 0);
    const orderId = `ORD-${new Date().getFullYear()}-${String(orders.length + 1).padStart(3, '0')}`;
    const now = new Date().toISOString();
    const newOrder = {
      id: orderId,
      customerName,
      phone,
      address: address || '',
      note:    note || '',
      total,
      status:  ORDER_STATUS.PENDING,
      needsConsultation: Boolean(needsConsultation),
      adminNote: '',
      userId:  userId || null,
      items,
      createdAt: now,
      updatedAt: now,
    };
    orders.push(newOrder);
    saveCollection('orders', orders);
    return newOrder;
  }
  return apiFetch('/orders', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateOrderStatus(id, status, extra = {}) {
  const { total, adminNote } = extra || {};
  if (await shouldUseStaticMode()) {
    const VALID = Object.values(ORDER_STATUS);
    if (!VALID.includes(status)) throw new Error(`Status tidak valid: "${status}".`);
    const orders = [...(await loadCollection('orders'))];
    const idx = orders.findIndex((o) => o.id === id);
    if (idx === -1) throw new Error(`Pesanan "${id}" tidak ditemukan.`);
    const parsedTotal = total !== undefined && total !== '' && !isNaN(Number(total))
      ? Math.max(0, Number(total))
      : orders[idx].total;
    orders[idx] = {
      ...orders[idx],
      status,
      total: parsedTotal,
      ...(adminNote !== undefined ? { adminNote: String(adminNote) } : {}),
      updatedAt: new Date().toISOString(),
    };
    saveCollection('orders', orders);
    return orders[idx];
  }
  return apiFetch(`/orders/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, total, adminNote }),
  });
}

export async function checkOrderStatus(orderId, phone) {
  if (await shouldUseStaticMode()) {
    const orders = await loadCollection('orders');
    const order = orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Pesanan tidak ditemukan.');
    const cleanInput  = (phone || '').replace(/\D/g, '');
    const cleanStored = (order.phone || '').replace(/\D/g, '');
    if (cleanInput !== cleanStored) {
      throw new Error('Pesanan tidak ditemukan. Periksa kembali kode pesanan dan nomor telepon.');
    }
    return order;
  }
  return apiFetch('/orders/check-status', { method: 'POST', body: JSON.stringify({ orderId, phone }) });
}

export async function getOrdersByCustomer(phoneOrUserId) {
  if (!phoneOrUserId) return [];
  if (await shouldUseStaticMode()) {
    const cleanPhone = String(phoneOrUserId).replace(/\D/g, '');
    const orders = await loadCollection('orders');
    return orders
      .filter((o) => {
        const stored = (o.phone || '').replace(/\D/g, '');
        return stored === cleanPhone || o.userId === phoneOrUserId;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  return apiFetch(`/orders/customer/${encodeURIComponent(phoneOrUserId)}`);
}

// ════════════════════════════════════════════════════════════
// AUTH & PENGGUNA
// ════════════════════════════════════════════════════════════

async function staticLogin(username, password, role) {
  if (!username || !password) throw new Error('Username dan password wajib diisi.');
  const trimmed = username.trim().toLowerCase();
  const users = await loadCollection('users');
  const found = users.find((u) => {
    const matchId =
      u.username.toLowerCase() === trimmed ||
      (u.email && u.email.toLowerCase() === trimmed) ||
      (u.phone && u.phone.replace(/\D/g, '') === trimmed.replace(/\D/g, ''));
    const matchPwd  = u.password === password;
    const matchRole = !role || u.role === role;
    return matchId && matchPwd && matchRole;
  });
  if (!found) throw new Error('Identitas atau kata sandi salah.');
  return { success: true, user: safeUser(found) };
}

async function staticRegister(data, role) {
  const { username, password, name, phone, email, address } = data || {};
  if (!username || !password || !name) {
    throw new Error('Username, password, dan nama wajib diisi.');
  }
  const users = [...(await loadCollection('users'))];
  if (users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase())) {
    throw new Error(`Username "${username}" sudah digunakan.`);
  }
  if (phone) {
    const cleanPhone = phone.replace(/\D/g, '');
    if (users.find((u) => u.phone && u.phone.replace(/\D/g, '') === cleanPhone)) {
      throw new Error('Nomor telepon sudah terdaftar.');
    }
  }
  const now = new Date().toISOString();
  const newUser = {
    id:        `user-${role === 'admin' ? 'admin' : 'cust'}-${Date.now()}`,
    username:  username.trim(),
    password,
    name:      name.trim(),
    role:      role || 'customer',
    email:     email || '',
    phone:     phone || '',
    address:   address || '',
    createdAt: now,
  };
  users.push(newUser);
  saveCollection('users', users);
  return { success: true, user: safeUser(newUser) };
}

export async function loginAdmin(username, password) {
  if (await shouldUseStaticMode()) {
    return staticLogin(username, password, USER_ROLES.ADMIN);
  }
  return apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password, role: 'admin' }),
  });
}

export async function loginCustomer(username, password) {
  if (await shouldUseStaticMode()) {
    return staticLogin(username, password, USER_ROLES.CUSTOMER);
  }
  return apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password, role: 'customer' }),
  });
}

export async function loginUser(username, password) {
  if (await shouldUseStaticMode()) {
    return staticLogin(username, password);
  }
  return apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function registerCustomer(data) {
  if (await shouldUseStaticMode()) {
    return staticRegister(data, USER_ROLES.CUSTOMER);
  }
  return apiFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ ...data, role: 'customer' }),
  });
}

export async function registerAdmin(data) {
  if (await shouldUseStaticMode()) {
    return staticRegister(data, USER_ROLES.ADMIN);
  }
  return apiFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ ...data, role: 'admin' }),
  });
}

export async function changePassword(username, oldPassword, newPassword) {
  if (await shouldUseStaticMode()) {
    const users = [...(await loadCollection('users'))];
    const idx = users.findIndex((u) => u.username.toLowerCase() === username?.trim().toLowerCase());
    if (idx === -1) throw new Error('Pengguna tidak ditemukan.');
    if (users[idx].password !== oldPassword) throw new Error('Kata sandi lama tidak cocok.');
    users[idx] = { ...users[idx], password: newPassword };
    saveCollection('users', users);
    return { success: true };
  }
  return apiFetch('/auth/change-password', {
    method: 'PATCH',
    body: JSON.stringify({ username, oldPassword, newPassword }),
  });
}

export async function resetPassword({ identifier, phone, newPassword, role } = {}) {
  if (!identifier || !phone || !newPassword) {
    throw new Error('Username/Email, nomor WhatsApp/HP, dan kata sandi baru wajib diisi.');
  }
  if (String(newPassword).length < 6) {
    throw new Error('Kata sandi baru minimal 6 karakter.');
  }
  if (await shouldUseStaticMode()) {
    const trimmedId  = String(identifier).trim().toLowerCase();
    const cleanPhone = String(phone).replace(/\D/g, '');
    const users = [...(await loadCollection('users'))];
    const idx = users.findIndex((u) => {
      const matchId =
        u.username.toLowerCase() === trimmedId ||
        (u.email && u.email.toLowerCase() === trimmedId);
      const matchRole = !role || u.role === role;
      return matchId && matchRole;
    });
    if (idx === -1) {
      throw new Error('Akun dengan username/email tersebut tidak ditemukan.');
    }
    const storedPhone = (users[idx].phone || '').replace(/\D/g, '');
    if (!storedPhone || storedPhone !== cleanPhone) {
      throw new Error('Nomor WhatsApp / HP tidak sesuai dengan akun yang terdaftar.');
    }
    users[idx] = { ...users[idx], password: String(newPassword) };
    saveCollection('users', users);
    return { success: true, username: users[idx].username };
  }
  return apiFetch('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ identifier, phone, newPassword, role }),
  });
}

export async function logoutAdmin() {
  return { success: true };
}

export async function logoutUser() {
  return { success: true };
}

// ════════════════════════════════════════════════════════════
// LAPORAN
// ════════════════════════════════════════════════════════════

export async function getReportSummary() {
  if (await shouldUseStaticMode()) {
    const orders         = await loadCollection('orders');
    const completed      = orders.filter((o) => o.status === ORDER_STATUS.DONE);
    const totalRevenue   = completed.reduce((s, o) => s + (o.total || 0), 0);
    const totalItemsSold = completed.reduce(
      (s, o) => s + (o.items?.reduce((si, i) => si + (i.quantity || 0), 0) || 0),
      0
    );
    return {
      totalOrders:     orders.length,
      completedOrders: completed.length,
      totalRevenue,
      totalItemsSold,
    };
  }
  return apiFetch('/reports/summary');
}

// ════════════════════════════════════════════════════════════
// PEMBAYARAN MIDTRANS
// ════════════════════════════════════════════════════════════

export const PAYMENT_STATUS = {
  UNPAID:  'Belum Dibayar',
  PENDING: 'Menunggu Pembayaran',
  PAID:    'Sudah Dibayar',
  FAILED:  'Gagal / Kedaluwarsa',
};

export async function getPaymentConfig() {
  if (await shouldUseStaticMode()) {
    return { isConfigured: false, clientKey: '', snapJsUrl: '', isProduction: false };
  }
  return apiFetch('/payment/config');
}

export async function createMidtransTransaction(orderId) {
  if (await shouldUseStaticMode()) {
    throw new Error('Pembayaran online Midtrans membutuhkan server backend aktif (jalankan di laptop atau hubungkan VITE_API_URL).');
  }
  return apiFetch('/payment/create-transaction', {
    method: 'POST',
    body: JSON.stringify({ orderId }),
  });
}

export async function verifyMidtransPayment(orderId, midtransOrderId) {
  if (await shouldUseStaticMode()) {
    throw new Error('Verifikasi Midtrans membutuhkan server backend aktif.');
  }
  return apiFetch(`/payment/verify/${encodeURIComponent(orderId)}`, {
    method: 'POST',
    body: JSON.stringify(midtransOrderId ? { midtransOrderId } : {}),
  });
}

// Kumpulan fungsi frontend untuk membaca dan mengubah data melalui API lokal .NET.
// Pada aplikasi desktop API memakai origin WebView; saat development request diteruskan oleh Vite.
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
// Token hanya disimpan di memori supaya aplikasi meminta PIN lagi setelah proses desktop dibuka ulang.
let appSessionToken = null;

// Jalankan fetch sekaligus siapkan header dan pesan error dengan format yang sama.
async function request(path, options = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(appSessionToken ? { 'X-RizamFinance-Session': appSessionToken } : {}),
      ...options.headers,
    },
  });

  // DELETE yang berhasil mengembalikan status 204 tanpa data JSON.
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  // Ambil pesan Problem Details dari .NET agar error dapat ditampilkan kepada pengguna.
  if (!response.ok) {
    throw new Error(payload?.detail ?? payload?.title ?? 'Permintaan tidak dapat diproses.');
  }

  return payload;
}

function rememberSecuritySession(payload) {
  appSessionToken = payload?.sessionToken ?? null;
  return payload;
}

// Ubah object filter menjadi query string dan lewati nilai yang kosong.
function toQueryString(values) {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

// Semua endpoint dikumpulkan di sini agar komponen React tidak memanggil fetch secara langsung.
export const financeApi = {
  getAppLockStatus: (signal) => request('/api/security/status', { signal }),
  enableAppLock: (pin) =>
    request('/api/security/setup', { method: 'POST', body: JSON.stringify({ pin }) }).then(
      rememberSecuritySession,
    ),
  unlockApp: (pin) =>
    request('/api/security/unlock', { method: 'POST', body: JSON.stringify({ pin }) }).then(
      rememberSecuritySession,
    ),
  changeAppPin: (currentPin, newPin) =>
    request('/api/security/pin', {
      method: 'PUT',
      body: JSON.stringify({ currentPin, newPin }),
    }).then(rememberSecuritySession),
  disableAppLock: (pin) =>
    request('/api/security/disable', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }).then(rememberSecuritySession),
  getDashboard: (chartPeriod, signal) =>
    request(`/api/dashboard${toQueryString({ chartPeriod })}`, { signal }),
  getTransactions: (filters = {}, signal) =>
    request(`/api/transactions${toQueryString(filters)}`, { signal }),
  createTransaction: (data) =>
    request('/api/transactions', { method: 'POST', body: JSON.stringify(data) }),
  updateTransaction: (id, data) =>
    request(`/api/transactions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTransaction: (id) => request(`/api/transactions/${id}`, { method: 'DELETE' }),
  setBalance: (data) => request('/api/balance', { method: 'POST', body: JSON.stringify(data) }),
  getFinancialSettings: (signal) => request('/api/settings/financial', { signal }),
  updateFinancialTarget: (data) =>
    request('/api/settings/financial', { method: 'PUT', body: JSON.stringify(data) }),
  getCategories: (type, signal) => request(`/api/categories${toQueryString({ type })}`, { signal }),
  createCategory: (data) =>
    request('/api/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id, data) =>
    request(`/api/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id) => request(`/api/categories/${id}`, { method: 'DELETE' }),
  createSubcategory: (categoryId, data) =>
    request(`/api/categories/${categoryId}/subcategories`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateSubcategory: (id, data) =>
    request(`/api/subcategories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSubcategory: (id) => request(`/api/subcategories/${id}`, { method: 'DELETE' }),
};

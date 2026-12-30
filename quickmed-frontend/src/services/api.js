import axios from 'axios';

export const API_BASE_URL =
  import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

export const AUTH_STORAGE_KEY = 'quickmed_auth_v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.token) {
        config.headers.Authorization = `Bearer ${parsed.token}`;
      }
    }
  } catch {
    // ignore malformed storage
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config?.url?.includes('/quickmed/auth/login') &&
      !error.config?.url?.includes('/quickmed/auth/register')
    ) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      window.dispatchEvent(new Event('quickmed:unauthorized'));
    }
    const message =
      error.response?.data?.message ||
      error.message ||
      'Unable to connect to MediPOS backend';
    const err = new Error(message);
    err.status = error.response?.status;
    err.details = error.response?.data?.data;
    return Promise.reject(err);
  }
);

export const quickmedApi = {
  health: () => apiClient.get('/health'),

  // Auth & Profile
  register: (payload) => apiClient.post('/quickmed/auth/register', payload),
  login: (payload) => apiClient.post('/quickmed/auth/login', payload),
  getProfile: () => apiClient.get('/quickmed/auth/me'),
  updateProfile: (payload) => apiClient.put('/quickmed/auth/me', payload),

  // Saved Addresses
  getAddresses: () => apiClient.get('/quickmed/addresses'),
  addAddress: (payload) => apiClient.post('/quickmed/addresses', payload),
  updateAddress: (id, payload) => apiClient.put(`/quickmed/addresses/${id}`, payload),
  setDefaultAddress: (id) => apiClient.patch(`/quickmed/addresses/${id}/default`),
  deleteAddress: (id) => apiClient.delete(`/quickmed/addresses/${id}`),

  // Phase 5 Discovery (6 KM eligibility + OSRM road routing + smart sorting)
  getPharmacies: (params) => apiClient.get('/quickmed/pharmacies', { params }),
  getPharmacy: (id, params) => apiClient.get(`/quickmed/pharmacies/${id}`, { params }),
  getPharmacyMedicines: (pharmacyId, params) =>
    apiClient.get(`/quickmed/pharmacies/${pharmacyId}/medicines`, { params }),
  getMedicineDetails: (pharmacyId, medicineId, params) =>
    apiClient.get(`/quickmed/pharmacies/${pharmacyId}/medicines/${medicineId}`, { params }),
  searchMedicines: (params) => apiClient.get('/quickmed/medicines/search', { params }),
  discoverMedicines: (params) => apiClient.get('/quickmed/medicines/discover', { params }),
  getCategories: () => apiClient.get('/quickmed/categories'),

  // Cart
  getCart: () => apiClient.get('/quickmed/cart'),
  addToCart: (payload) => apiClient.post('/quickmed/cart/items', payload),
  updateCartItem: (itemId, quantity) =>
    apiClient.put(`/quickmed/cart/items/${itemId}`, { quantity }),
  removeCartItem: (itemId) => apiClient.delete(`/quickmed/cart/items/${itemId}`),
  clearCart: () => apiClient.delete('/quickmed/cart'),

  // Prescriptions
  uploadPrescription: (formData) =>
    apiClient.post('/quickmed/prescriptions', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getPrescriptions: () => apiClient.get('/quickmed/prescriptions'),
  fetchPrescriptionBlob: async (id) => {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    const token = raw ? JSON.parse(raw)?.token : null;
    const res = await axios.get(`${API_BASE_URL}/quickmed/prescriptions/${id}/file`, {
      responseType: 'blob',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return res.data;
  },

  // Phase 6 Payments, Orders & Timeline
  initiatePayment: (paymentMode) =>
    apiClient.post('/quickmed/orders/payment/initiate', { paymentMode }),
  verifyPayment: (payload) =>
    apiClient.post('/quickmed/orders/payment/verify', payload),
  checkout: (payload) => apiClient.post('/quickmed/orders/checkout', payload),
  getOrders: (params) => apiClient.get('/quickmed/orders', { params }),
  getOrderById: (id) => apiClient.get(`/quickmed/orders/${id}`),
  getOrderTimeline: (id) => apiClient.get(`/quickmed/orders/${id}/timeline`),
  getLiveTracking: (id) => apiClient.get(`/quickmed/orders/${id}/tracking`),
  getNotifications: (params) => apiClient.get('/quickmed/notifications', { params }),
  getUnreadNotificationsCount: () => apiClient.get('/quickmed/notifications/unread-count'),
  markNotificationRead: (id) => apiClient.patch(`/quickmed/notifications/${id}/read`),
  trackOrder: (orderNumber) =>
    apiClient.get(`/quickmed/orders/track/${encodeURIComponent(orderNumber)}`),
  cancelOrder: (id, reason) =>
    apiClient.post(`/quickmed/orders/${id}/cancel`, { reason }),
};

export function formatINR(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));
}

export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

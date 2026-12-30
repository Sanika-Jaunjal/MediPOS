import axios from 'axios';

export const API_BASE_URL =
  import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

export const DELIVERY_AUTH_KEY = 'quickmed_delivery_auth_v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  try {
    const raw = localStorage.getItem(DELIVERY_AUTH_KEY);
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
      !error.config?.url?.includes('/delivery/auth/login') &&
      !error.config?.url?.includes('/delivery/auth/register')
    ) {
      localStorage.removeItem(DELIVERY_AUTH_KEY);
      window.dispatchEvent(new Event('delivery:unauthorized'));
    }
    const message =
      error.response?.data?.message ||
      error.message ||
      'Unable to reach MediPOS backend';
    return Promise.reject(new Error(message));
  }
);

export const deliveryApi = {
  register: (payload) => apiClient.post('/delivery/auth/register', payload),
  login: (payload) => apiClient.post('/delivery/auth/login', payload),
  getMe: () => apiClient.get('/delivery/me'),
  setAvailability: (onlineAvailable) =>
    apiClient.patch('/delivery/availability', { onlineAvailable }),
  updateLocation: (latitude, longitude) =>
    apiClient.post('/delivery/location', { latitude, longitude }),
  getAssignments: () => apiClient.get('/delivery/assignments'),
  getHistory: (params) => apiClient.get('/delivery/history', { params }),
  accept: (id) => apiClient.post(`/delivery/assignments/${id}/accept`),
  reject: (id, reason) => apiClient.post(`/delivery/assignments/${id}/reject`, { reason }),
  pickup: (id) => apiClient.post(`/delivery/assignments/${id}/pickup`),
  outForDelivery: (id) => apiClient.post(`/delivery/assignments/${id}/out-for-delivery`),
  deliverWithOtp: (id, otp) => apiClient.post(`/delivery/assignments/${id}/deliver`, { otp }),
  fail: (id, reason) => apiClient.post(`/delivery/assignments/${id}/fail`, { reason }),
};

export function formatINR(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

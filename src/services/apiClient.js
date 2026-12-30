import axios from 'axios';
import { API_CONFIG } from './apiConfig';

/**
 * Central Axios HTTP client for communicating with the MediPOS Java Spring Boot + MySQL backend.
 */
export const apiClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  try {
    const raw = localStorage.getItem('medipos_auth_user_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.token) {
        config.headers.Authorization = `Bearer ${parsed.token}`;
      }
    }
  } catch {
    // Ignore malformed auth storage
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('medipos_auth_user_v1');
      window.dispatchEvent(new Event('medipos:unauthorized'));
    }
    const message =
      error.response?.data?.message ||
      error.message ||
      'Unable to reach MediPOS backend server';
    return Promise.reject(new Error(message));
  }
);

export const backendApi = {
  // Health
  checkHealth: () => apiClient.get(API_CONFIG.ENDPOINTS.HEALTH),

  // Auth
  login: (payload) => apiClient.post('/auth/login', payload),

  // Medicines
  getMedicines: () => apiClient.get(API_CONFIG.ENDPOINTS.MEDICINES),
  getMedicineById: (id) => apiClient.get(`${API_CONFIG.ENDPOINTS.MEDICINES}/${id}`),
  createMedicine: (payload) => apiClient.post(API_CONFIG.ENDPOINTS.MEDICINES, payload),
  updateMedicine: (id, payload) => apiClient.put(`${API_CONFIG.ENDPOINTS.MEDICINES}/${id}`, payload),
  deleteMedicine: (id) => apiClient.delete(`${API_CONFIG.ENDPOINTS.MEDICINES}/${id}`),
  searchMedicines: (params) => apiClient.get(`${API_CONFIG.ENDPOINTS.MEDICINES}/search`, { params }),

  // Smart Receiving (Barcode & OCR)
  receiveFromScan: (payload) => apiClient.post('/receiving/scan', payload),
  parseOcrText: (rawText) => apiClient.post('/receiving/ocr-parse', { rawText }),

  // Inventory
  getInventoryLogs: () => apiClient.get('/inventory/logs'),
  adjustStock: (payload) => apiClient.post('/inventory/adjust', payload),

  // Sales & Billing
  getInvoices: () => apiClient.get('/billing/invoices'),
  createInvoice: (payload) => apiClient.post('/billing/invoices', payload),

  // Lend / Borrow (Udhar Ledger)
  getUdharRecords: () => apiClient.get('/udhar'),
  createUdharRecord: (payload) => apiClient.post('/udhar', payload),
  recordUdharPayment: (id, payload) => apiClient.post(`/udhar/${id}/pay`, payload),
  deleteUdharRecord: (id) => apiClient.delete(`/udhar/${id}`),

  // Suppliers
  getSuppliers: () => apiClient.get('/suppliers'),
  createSupplier: (payload) => apiClient.post('/suppliers', payload),
  updateSupplier: (id, payload) => apiClient.put(`/suppliers/${id}`, payload),
  deleteSupplier: (id) => apiClient.delete(`/suppliers/${id}`),

  // Purchase Orders
  getPurchaseOrders: () => apiClient.get('/purchase-orders'),
  createPurchaseOrder: (payload) => apiClient.post('/purchase-orders', payload),
  updatePurchaseOrderStatus: (id, status) => apiClient.patch(`/purchase-orders/${id}/status`, { status }),
  deletePurchaseOrder: (id) => apiClient.delete(`/purchase-orders/${id}`),

  // Dashboard & AI Insights
  getDashboardSummary: () => apiClient.get('/dashboard/summary'),
  getAiInsights: () => apiClient.get('/ai/insights'),

  // QuickMed Online Orders & Prescription Verification (Phase 6)
  getQuickMedOrders: (params) => apiClient.get('/pharmacy/orders', { params }),
  getQuickMedOrderTimeline: (id) => apiClient.get(`/pharmacy/orders/${id}/timeline`),
  updateQuickMedOrderStatus: (id, payload) => apiClient.patch(`/pharmacy/orders/${id}/status`, payload),
  getQuickMedPrescriptions: (params) => apiClient.get('/pharmacy/prescriptions', { params }),
  verifyQuickMedPrescription: (id, payload) => apiClient.patch(`/pharmacy/prescriptions/${id}/verify`, payload),
  getDeliveryPartners: () => apiClient.get('/pharmacy/delivery-partners'),
  assignDeliveryPartner: (orderId, partnerId) =>
    apiClient.post(`/pharmacy/orders/${orderId}/assign-delivery`, partnerId ? { partnerId } : {}),
};

/**
 * API Configuration for Java 21 + Spring Boot + MongoDB Atlas backend.
 * Reads base URL from Vite environment variables (.env).
 */

export const API_CONFIG = {
  USE_REMOTE_API: import.meta.env?.VITE_USE_REMOTE_API === 'true',
  BASE_URL: import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
  TIMEOUT_MS: 10000,
  ENDPOINTS: {
    HEALTH: '/health',
    MEDICINES: '/medicines',
    INVENTORY_LOGS: '/inventory/logs',
    SUPPLIERS: '/suppliers',
    PURCHASE_ORDERS: '/purchase-orders',
    INVOICES: '/billing/invoices',
    OCR_EXTRACT: '/receiving/ocr-extract',
    AI_INSIGHTS: '/ai/insights',
  },
};

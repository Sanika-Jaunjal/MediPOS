import {
  SEED_INVENTORY_LOGS,
  SEED_INVOICES,
  SEED_MEDICINES,
  SEED_PURCHASE_ORDERS,
  SEED_SUPPLIERS,
} from '../data/seedData';
import { API_CONFIG } from './apiConfig';

const STORAGE_KEYS = {
  MEDICINES: 'medipos_medicines_v1',
  SUPPLIERS: 'medipos_suppliers_v1',
  INVOICES: 'medipos_invoices_v1',
  LOGS: 'medipos_inventory_logs_v1',
  PURCHASE_ORDERS: 'medipos_purchase_orders_v1',
  PHARMACY_PROFILE: 'medipos_profile_v1',
};

const readStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const writeStorage = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.error('LocalStorage write failed:', err);
  }
};

/**
 * Service abstraction layer.
 * Currently backed by LocalStorage; structured to mirror Spring Boot REST endpoints in API_CONFIG.
 */
export const pharmacyService = {
  getApiMetadata: () => ({
    mode: API_CONFIG.USE_REMOTE_API ? 'Spring Boot REST API' : 'LocalStorage Persistence',
    baseUrl: API_CONFIG.BASE_URL,
  }),

  loadAll: () => ({
    medicines: readStorage(STORAGE_KEYS.MEDICINES, SEED_MEDICINES),
    suppliers: readStorage(STORAGE_KEYS.SUPPLIERS, SEED_SUPPLIERS),
    invoices: readStorage(STORAGE_KEYS.INVOICES, SEED_INVOICES),
    inventoryLogs: readStorage(STORAGE_KEYS.LOGS, SEED_INVENTORY_LOGS),
    purchaseOrders: readStorage(STORAGE_KEYS.PURCHASE_ORDERS, SEED_PURCHASE_ORDERS),
  }),

  saveMedicines: (medicines) => writeStorage(STORAGE_KEYS.MEDICINES, medicines),
  saveSuppliers: (suppliers) => writeStorage(STORAGE_KEYS.SUPPLIERS, suppliers),
  saveInvoices: (invoices) => writeStorage(STORAGE_KEYS.INVOICES, invoices),
  saveInventoryLogs: (logs) => writeStorage(STORAGE_KEYS.LOGS, logs),
  savePurchaseOrders: (orders) => writeStorage(STORAGE_KEYS.PURCHASE_ORDERS, orders),

  resetDemoData: () => {
    writeStorage(STORAGE_KEYS.MEDICINES, SEED_MEDICINES);
    writeStorage(STORAGE_KEYS.SUPPLIERS, SEED_SUPPLIERS);
    writeStorage(STORAGE_KEYS.INVOICES, SEED_INVOICES);
    writeStorage(STORAGE_KEYS.LOGS, SEED_INVENTORY_LOGS);
    writeStorage(STORAGE_KEYS.PURCHASE_ORDERS, SEED_PURCHASE_ORDERS);
    return {
      medicines: SEED_MEDICINES,
      suppliers: SEED_SUPPLIERS,
      invoices: SEED_INVOICES,
      inventoryLogs: SEED_INVENTORY_LOGS,
      purchaseOrders: SEED_PURCHASE_ORDERS,
    };
  },
};

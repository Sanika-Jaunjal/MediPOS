import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { backendApi } from '../services/apiClient';
import { API_CONFIG } from '../services/apiConfig';
import { pharmacyService } from '../services/pharmacyService';
import { getDaysUntilExpiry } from '../utils/formatters';
import { useAuth } from './AuthContext';

const PharmacyContext = createContext(null);

const EMPTY_DATA = {
  medicines: [],
  suppliers: [],
  invoices: [],
  inventoryLogs: [],
  purchaseOrders: [],
};

export const PharmacyProvider = ({ children }) => {
  const { user } = useAuth();
  const isRemote = API_CONFIG.USE_REMOTE_API;

  const initial = useMemo(
    () => (isRemote ? EMPTY_DATA : pharmacyService.loadAll()),
    [isRemote]
  );

  const [medicines, setMedicines] = useState(initial.medicines);
  const [suppliers, setSuppliers] = useState(initial.suppliers);
  const [invoices, setInvoices] = useState(initial.invoices);
  const [inventoryLogs, setInventoryLogs] = useState(initial.inventoryLogs);
  const [purchaseOrders, setPurchaseOrders] = useState(initial.purchaseOrders);
  const [udharRecords, setUdharRecords] = useState([]);
  const [dashboardSummary, setDashboardSummary] = useState(null);
  const [aiInsights, setAiInsights] = useState(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [backendStatus, setBackendStatus] = useState(isRemote ? 'checking' : 'offline');

  const refreshAnalytics = useCallback(async () => {
    if (!isRemote || !user?.token) return;
    try {
      const [dashRes, aiRes] = await Promise.all([
        backendApi.getDashboardSummary().catch(() => null),
        backendApi.getAiInsights().catch(() => null),
      ]);
      if (dashRes?.success && dashRes.data) {
        setDashboardSummary(dashRes.data);
      }
      if (aiRes?.success && aiRes.data) {
        setAiInsights(aiRes.data);
      }
    } catch {
      // Ignore transient analytics refresh errors
    }
  }, [isRemote, user?.token]);

  const checkBackendConnection = useCallback(async () => {
    if (!isRemote) {
      setBackendStatus('offline');
      return false;
    }
    setBackendStatus('checking');
    try {
      await backendApi.checkHealth();
      if (!user?.token) {
        setBackendStatus('connected');
        return true;
      }
      const [medRes, logRes, invRes, supRes, poRes, udharRes, dashRes, aiRes] = await Promise.all([
        backendApi.getMedicines(),
        backendApi.getInventoryLogs().catch(() => null),
        backendApi.getInvoices().catch(() => null),
        backendApi.getSuppliers().catch(() => null),
        backendApi.getPurchaseOrders().catch(() => null),
        backendApi.getUdharRecords().catch(() => null),
        backendApi.getDashboardSummary().catch(() => null),
        backendApi.getAiInsights().catch(() => null),
      ]);
      if (medRes?.success && Array.isArray(medRes.data)) {
        setMedicines(medRes.data);
      }
      if (logRes?.success && Array.isArray(logRes.data)) {
        setInventoryLogs(logRes.data);
      }
      if (invRes?.success && Array.isArray(invRes.data)) {
        setInvoices(invRes.data);
      }
      if (supRes?.success && Array.isArray(supRes.data)) {
        setSuppliers(supRes.data);
      }
      if (poRes?.success && Array.isArray(poRes.data)) {
        setPurchaseOrders(poRes.data);
      }
      if (udharRes?.success && Array.isArray(udharRes.data)) {
        setUdharRecords(udharRes.data);
      }
      if (dashRes?.success && dashRes.data) {
        setDashboardSummary(dashRes.data);
      }
      if (aiRes?.success && aiRes.data) {
        setAiInsights(aiRes.data);
      }
      setBackendStatus('connected');
      return true;
    } catch {
      setBackendStatus('offline');
      return false;
    }
  }, [isRemote, user?.token]);

  useEffect(() => {
    checkBackendConnection();
  }, [checkBackendConnection]);

  // Persist to LocalStorage only when running in offline/demo mode
  useEffect(() => {
    if (!isRemote) pharmacyService.saveMedicines(medicines);
  }, [isRemote, medicines]);

  useEffect(() => {
    if (!isRemote) pharmacyService.saveSuppliers(suppliers);
  }, [isRemote, suppliers]);

  useEffect(() => {
    if (!isRemote) pharmacyService.saveInvoices(invoices);
  }, [isRemote, invoices]);

  useEffect(() => {
    if (!isRemote) pharmacyService.saveInventoryLogs(inventoryLogs);
  }, [isRemote, inventoryLogs]);

  useEffect(() => {
    if (!isRemote) pharmacyService.savePurchaseOrders(purchaseOrders);
  }, [isRemote, purchaseOrders]);

  const appendLocalLog = (entry) => {
    const newLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString(),
      performedBy: user?.name || 'Pharmacist',
      ...entry,
    };
    setInventoryLogs((prev) => [newLog, ...prev]);
  };

  // --- Medicine CRUD (MySQL via Spring Boot) ---
  const addMedicine = async (medData) => {
    const payload = {
      ...medData,
      stock: Number(medData.stock) || 0,
      reorderLevel: Number(medData.reorderLevel) || 20,
      mrp: Number(medData.mrp) || 0,
      purchasePrice: Number(medData.purchasePrice) || 0,
      gstRate: Number(medData.gstRate) || 12,
      supplierId:
        medData.supplierId && !String(medData.supplierId).startsWith('sup-')
          ? Number(medData.supplierId)
          : null,
    };

    if (isRemote) {
      const res = await backendApi.createMedicine(payload);
      const saved = res?.data;
      if (saved) {
        setMedicines((prev) => [saved, ...prev]);
      }
      backendApi.getInventoryLogs().then((l) => {
        if (l?.data) setInventoryLogs(l.data);
      }).catch(() => {});
      refreshAnalytics();
      return saved;
    }

    const tempMed = { ...payload, id: `med-${Date.now()}` };
    setMedicines((prev) => [tempMed, ...prev]);
    appendLocalLog({
      medicineId: tempMed.id,
      medicineName: tempMed.name,
      batchNumber: tempMed.batchNumber,
      type: 'STOCK_IN',
      qtyChange: tempMed.stock,
      reason: 'New medicine added to catalog',
    });
    return tempMed;
  };

  const updateMedicine = async (id, updates) => {
    const existing = medicines.find((m) => m.id === id);
    const mergedPayload = {
      ...(existing || {}),
      ...updates,
      stock: Number(updates.stock ?? existing?.stock ?? 0),
      reorderLevel: Number(updates.reorderLevel ?? existing?.reorderLevel ?? 20),
      mrp: Number(updates.mrp ?? existing?.mrp ?? 0),
      purchasePrice: Number(updates.purchasePrice ?? existing?.purchasePrice ?? 0),
      gstRate: Number(updates.gstRate ?? existing?.gstRate ?? 12),
    };

    if (isRemote) {
      const apiPayload = {
        ...mergedPayload,
        supplierId:
          mergedPayload.supplierId && !String(mergedPayload.supplierId).startsWith('sup-')
            ? Number(mergedPayload.supplierId)
            : null,
      };
      const res = await backendApi.updateMedicine(id, apiPayload);
      const saved = res?.data || mergedPayload;
      setMedicines((prev) => prev.map((m) => (m.id === id ? saved : m)));
      refreshAnalytics();
      return saved;
    }

    setMedicines((prev) => prev.map((m) => (m.id === id ? mergedPayload : m)));
    return mergedPayload;
  };

  const deleteMedicine = async (id) => {
    if (isRemote) {
      await backendApi.deleteMedicine(id);
      setMedicines((prev) => prev.filter((m) => m.id !== id));
      refreshAnalytics();
      return;
    }
    setMedicines((prev) => prev.filter((m) => m.id !== id));
  };

  // --- Inventory Adjustment (MySQL via Spring Boot) ---
  const adjustStock = async (medicineId, qtyDelta, type, reason) => {
    const target = medicines.find((m) => m.id === medicineId);
    if (!target) return;

    if (isRemote) {
      const res = await backendApi.adjustStock({
        medicineId: Number(medicineId),
        qtyDelta,
        type,
        reason: reason || 'Manual stock adjustment',
      });
      if (res?.data?.medicine) {
        setMedicines((prev) =>
          prev.map((m) => (m.id === medicineId ? res.data.medicine : m))
        );
      } else {
        const nextStock = Math.max(0, target.stock + qtyDelta);
        setMedicines((prev) =>
          prev.map((m) => (m.id === medicineId ? { ...m, stock: nextStock } : m))
        );
      }
      backendApi.getInventoryLogs().then((l) => {
        if (l?.data) setInventoryLogs(l.data);
      }).catch(() => {});
      refreshAnalytics();
      return;
    }

    const nextStock = Math.max(0, target.stock + qtyDelta);
    setMedicines((prev) =>
      prev.map((m) => (m.id === medicineId ? { ...m, stock: nextStock } : m))
    );
    appendLocalLog({
      medicineId: target.id,
      medicineName: target.name,
      batchNumber: target.batchNumber,
      type,
      qtyChange: qtyDelta,
      reason: reason || 'Manual stock adjustment',
    });
  };

  // --- Smart Stock Receiving (OCR / Barcode / Camera -> MySQL) ---
  const receiveStockFromScan = async (payload) => {
    const qty = Number(payload.quantity) || 0;

    if (isRemote) {
      const res = await backendApi.receiveFromScan({
        medicineName: payload.medicineName,
        genericName: payload.genericName || 'Generic Composition',
        manufacturer: payload.manufacturer || 'Pharma India Ltd',
        category: payload.category || 'General',
        schedule: payload.schedule || 'Schedule H',
        batchNumber: payload.batchNumber,
        barcode: payload.barcode || null,
        hsnCode: payload.hsnCode || '30049099',
        packSize: payload.packSize || '10 Tablets / Strip',
        quantity: qty,
        mrp: Number(payload.mrp),
        purchasePrice: Number(payload.purchasePrice) || Number(payload.mrp) * 0.75,
        gstRate: Number(payload.gstRate) || 12,
        expiryDate: payload.expiryDate,
        supplierId:
          payload.supplierId && !String(payload.supplierId).startsWith('sup-')
            ? Number(payload.supplierId)
            : null,
        rackLocation: payload.rackLocation || 'A-12',
        source: payload.source || 'OCR',
      });

      const savedMed = res?.data?.medicine;
      const action = res?.data?.action || 'CREATED';
      if (savedMed) {
        setMedicines((prev) => {
          const idx = prev.findIndex(
            (m) => m.id === savedMed.id || m.name.toLowerCase() === savedMed.name.toLowerCase()
          );
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = savedMed;
            return copy;
          }
          return [savedMed, ...prev];
        });
      }
      backendApi.getInventoryLogs().then((l) => {
        if (l?.data) setInventoryLogs(l.data);
      }).catch(() => {});
      refreshAnalytics();
      return { action, medicine: savedMed };
    }

    const existing = medicines.find(
      (m) =>
        (payload.barcode && m.barcode === payload.barcode) ||
        m.name.toLowerCase() === payload.medicineName.toLowerCase()
    );

    if (existing) {
      setMedicines((prev) =>
        prev.map((m) =>
          m.id === existing.id
            ? {
                ...m,
                stock: m.stock + qty,
                batchNumber: payload.batchNumber || m.batchNumber,
                expiryDate: payload.expiryDate || m.expiryDate,
                mrp: Number(payload.mrp) || m.mrp,
                purchasePrice: Number(payload.purchasePrice) || m.purchasePrice,
              }
            : m
        )
      );
      appendLocalLog({
        medicineId: existing.id,
        medicineName: existing.name,
        batchNumber: payload.batchNumber || existing.batchNumber,
        type: 'STOCK_IN',
        qtyChange: qty,
        reason: `Smart ${payload.source || 'OCR'} Receiving`,
      });
      return { action: 'UPDATED', medicine: existing };
    }

    const tempMed = {
      name: payload.medicineName,
      genericName: payload.genericName || 'Generic Composition',
      manufacturer: payload.manufacturer || 'Pharma India Ltd',
      category: payload.category || 'General',
      schedule: payload.schedule || 'Schedule H',
      batchNumber: payload.batchNumber,
      barcode: payload.barcode || `89012345${Date.now().toString().slice(-5)}`,
      hsnCode: payload.hsnCode || '30049099',
      packSize: payload.packSize || '10 Tablets / Strip',
      stock: qty,
      reorderLevel: 25,
      mrp: Number(payload.mrp),
      purchasePrice: Number(payload.purchasePrice),
      gstRate: Number(payload.gstRate) || 12,
      expiryDate: payload.expiryDate,
      supplierId: payload.supplierId || suppliers[0]?.id || 'sup-1',
      rackLocation: payload.rackLocation || 'A-12',
      id: `med-${Date.now()}`,
    };
    setMedicines((prev) => [tempMed, ...prev]);
    appendLocalLog({
      medicineId: tempMed.id,
      medicineName: tempMed.name,
      batchNumber: tempMed.batchNumber,
      type: 'STOCK_IN',
      qtyChange: qty,
      reason: `Smart ${payload.source || 'OCR'} Receiving`,
    });
    return { action: 'CREATED', medicine: tempMed };
  };

  // --- POS Billing & Invoice Generation (Deducts Stock in MySQL) ---
  const createInvoice = async ({
    customerName,
    customerPhone,
    doctorName,
    paymentMode,
    discountPercent,
    cartItems,
    totals,
  }) => {
    if (isRemote) {
      const res = await backendApi.createInvoice({
        customerName: customerName || 'Walk-in Customer',
        customerPhone: customerPhone || '—',
        doctorName: doctorName || 'Walk-in OTC',
        paymentMode: paymentMode || 'UPI',
        discountPercent: Number(discountPercent) || 0,
        items: cartItems.map((c) => ({ medicineId: Number(c.id), qty: c.qty })),
      });
      const savedInvoice = res?.data;
      if (savedInvoice) {
        setInvoices((prev) => [savedInvoice, ...prev]);
      }
      // Refresh medicines, logs & udhar records from MySQL
      Promise.all([
        backendApi.getMedicines().then((m) => {
          if (m?.data) setMedicines(m.data);
        }),
        backendApi.getInventoryLogs().then((l) => {
          if (l?.data) setInventoryLogs(l.data);
        }),
        paymentMode === 'Udhar'
          ? backendApi.getUdharRecords().then((u) => {
              if (u?.data) setUdharRecords(u.data);
            })
          : Promise.resolve(),
      ]).catch(() => {});
      refreshAnalytics();
      return savedInvoice;
    }

    const nextNum = 1001 + invoices.length;
    const invoiceNumber = `INV-2026-${nextNum}`;
    const newInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber,
      date: new Date().toISOString(),
      customerName: customerName || 'Walk-in Customer',
      customerPhone: customerPhone || '—',
      doctorName: doctorName || 'Walk-in OTC',
      paymentMode: paymentMode || 'UPI',
      discountPercent: Number(discountPercent) || 0,
      items: cartItems.map((c) => ({
        medicineId: c.id,
        name: c.name,
        batchNumber: c.batchNumber,
        qty: c.qty,
        mrp: c.mrp,
        gstRate: c.gstRate,
      })),
      grossTotal: totals.grossTotal,
      discountAmount: totals.discountAmount,
      totalGst: totals.totalGst,
      netPayable: totals.netPayable,
    };

    setMedicines((prev) =>
      prev.map((m) => {
        const sold = cartItems.find((c) => c.id === m.id);
        if (!sold) return m;
        return { ...m, stock: Math.max(0, m.stock - sold.qty) };
      })
    );

    cartItems.forEach((c) => {
      appendLocalLog({
        medicineId: c.id,
        medicineName: c.name,
        batchNumber: c.batchNumber,
        type: 'SALE',
        qtyChange: -c.qty,
        reason: `POS Sale ${invoiceNumber}`,
        performedBy: 'POS Terminal #1',
      });
    });

    setInvoices((prev) => [newInvoice, ...prev]);
    return newInvoice;
  };

  // --- Supplier CRUD (MySQL via Spring Boot) ---
  const addSupplier = async (supData) => {
    if (isRemote) {
      const res = await backendApi.createSupplier({
        name: supData.name,
        contactPerson: supData.contactPerson,
        phone: supData.phone,
        email: supData.email || null,
        city: supData.city || null,
        gstin: supData.gstin,
        drugLicense: supData.drugLicense,
        paymentTerms: supData.paymentTerms || 'Net 30 Days',
        rating: Number(supData.rating) || 4.5,
        status: 'Active',
      });
      const saved = res?.data;
      if (saved) {
        setSuppliers((prev) => [saved, ...prev]);
      }
      refreshAnalytics();
      return saved;
    }

    const tempSup = {
      ...supData,
      id: `sup-${Date.now()}`,
      rating: Number(supData.rating) || 4.5,
      totalOrders: 0,
      status: 'Active',
    };
    setSuppliers((prev) => [tempSup, ...prev]);
    return tempSup;
  };

  const updateSupplier = async (id, updates) => {
    const existing = suppliers.find((s) => s.id === id);
    const merged = {
      ...(existing || {}),
      ...updates,
      rating: Number(updates.rating ?? existing?.rating) || 4.5,
    };

    if (isRemote) {
      const res = await backendApi.updateSupplier(id, {
        name: merged.name,
        contactPerson: merged.contactPerson,
        phone: merged.phone,
        email: merged.email || null,
        city: merged.city || null,
        gstin: merged.gstin,
        drugLicense: merged.drugLicense,
        paymentTerms: merged.paymentTerms || 'Net 30 Days',
        rating: Number(merged.rating) || 4.5,
        status: merged.status || 'Active',
      });
      const saved = res?.data || merged;
      setSuppliers((prev) => prev.map((s) => (s.id === id ? saved : s)));
      return saved;
    }

    setSuppliers((prev) => prev.map((s) => (s.id === id ? merged : s)));
    return merged;
  };

  const deleteSupplier = async (id) => {
    if (isRemote) {
      await backendApi.deleteSupplier(id);
      setSuppliers((prev) => prev.filter((s) => s.id !== id));
      refreshAnalytics();
      return;
    }
    setSuppliers((prev) => prev.filter((s) => s.id !== id));
  };

  // --- Purchase Orders (MySQL via Spring Boot) ---
  const createPurchaseOrder = async ({ supplierId, itemsSummary, totalAmount, expectedDate }) => {
    const resolvedSupplierId = supplierId ?? suppliers[0]?.id;

    if (isRemote) {
      const res = await backendApi.createPurchaseOrder({
        supplierId: Number(resolvedSupplierId),
        itemsSummary,
        totalAmount: Number(totalAmount) || 0,
        expectedDate: expectedDate || new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
        status: 'Ordered',
      });
      const saved = res?.data;
      if (saved) {
        setPurchaseOrders((prev) => [saved, ...prev]);
        setSuppliers((prev) =>
          prev.map((s) =>
            String(s.id) === String(resolvedSupplierId)
              ? { ...s, totalOrders: (s.totalOrders || 0) + 1 }
              : s
          )
        );
      }
      refreshAnalytics();
      return saved;
    }

    const sup = suppliers.find((s) => String(s.id) === String(resolvedSupplierId));
    const po = {
      id: `po-${Date.now()}`,
      poNumber: `PO-2026-${401 + purchaseOrders.length}`,
      supplierId: resolvedSupplierId,
      supplierName: sup?.name || 'Registered Distributor',
      date: new Date().toISOString().slice(0, 10),
      expectedDate: expectedDate || new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      itemsSummary,
      totalAmount: Number(totalAmount) || 0,
      status: 'Ordered',
    };
    setPurchaseOrders((prev) => [po, ...prev]);
    setSuppliers((prev) =>
      prev.map((s) =>
        String(s.id) === String(resolvedSupplierId)
          ? { ...s, totalOrders: (s.totalOrders || 0) + 1 }
          : s
      )
    );
    return po;
  };

  const updatePurchaseOrderStatus = async (id, status) => {
    if (isRemote) {
      const res = await backendApi.updatePurchaseOrderStatus(id, status);
      const saved = res?.data;
      setPurchaseOrders((prev) =>
        prev.map((p) => (p.id === id ? saved || { ...p, status } : p))
      );
      refreshAnalytics();
      return saved;
    }
    setPurchaseOrders((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
  };

  // --- Lend / Borrow (Udhar Ledger in MySQL) ---
  const addUdharRecord = async (payload) => {
    if (isRemote) {
      const res = await backendApi.createUdharRecord(payload);
      const saved = res?.data;
      if (saved) {
        setUdharRecords((prev) => [saved, ...prev]);
      }
      return saved;
    }
    const localRec = {
      ...payload,
      id: `udh-${Date.now()}`,
      paidAmount: 0,
      remainingAmount: Number(payload.totalAmount) || 0,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    setUdharRecords((prev) => [localRec, ...prev]);
    return localRec;
  };

  const payUdharRecord = async (id, amount, notes) => {
    if (isRemote) {
      const res = await backendApi.recordUdharPayment(id, { amount, notes });
      const updated = res?.data;
      if (updated) {
        setUdharRecords((prev) => prev.map((r) => (r.id === id ? updated : r)));
      }
      return updated;
    }
    setUdharRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const paid = Number(r.paidAmount || 0) + Number(amount);
        const rem = Math.max(0, Number(r.totalAmount) - paid);
        return { ...r, paidAmount: paid, remainingAmount: rem, status: rem === 0 ? 'SETTLED' : 'PARTIAL' };
      })
    );
  };

  const deleteUdharRecord = async (id) => {
    if (isRemote) {
      await backendApi.deleteUdharRecord(id);
    }
    setUdharRecords((prev) => prev.filter((r) => r.id !== id));
  };

  // --- Refresh / Reset Data ---
  const resetAllData = async () => {
    if (isRemote) {
      await checkBackendConnection();
      return;
    }
    const fresh = pharmacyService.resetDemoData();
    setMedicines(fresh.medicines);
    setSuppliers(fresh.suppliers);
    setInvoices(fresh.invoices);
    setInventoryLogs(fresh.inventoryLogs);
    setPurchaseOrders(fresh.purchaseOrders);
  };

  // --- Derived Alerts & Analytics ---
  const alertsSummary = useMemo(() => {
    const lowStock = medicines.filter((m) => m.stock <= m.reorderLevel && getDaysUntilExpiry(m.expiryDate) >= 0);
    const expiringSoon = medicines.filter((m) => {
      const days = getDaysUntilExpiry(m.expiryDate);
      return days >= 0 && days <= 30;
    });
    const expired = medicines.filter((m) => getDaysUntilExpiry(m.expiryDate) < 0);

    return {
      lowStock,
      expiringSoon,
      expired,
      totalAlerts: lowStock.length + expiringSoon.length + expired.length,
    };
  }, [medicines]);

  return (
    <PharmacyContext.Provider
      value={{
        medicines,
        suppliers,
        invoices,
        inventoryLogs,
        purchaseOrders,
        udharRecords,
        dashboardSummary,
        aiInsights,
        alertsSummary,
        backendStatus,
        checkBackendConnection,
        refreshAnalytics,
        globalSearch,
        setGlobalSearch,
        addMedicine,
        updateMedicine,
        deleteMedicine,
        adjustStock,
        receiveStockFromScan,
        createInvoice,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        createPurchaseOrder,
        updatePurchaseOrderStatus,
        addUdharRecord,
        payUdharRecord,
        deleteUdharRecord,
        resetAllData,
      }}
    >
      {children}
    </PharmacyContext.Provider>
  );
};

export const usePharmacy = () => {
  const ctx = useContext(PharmacyContext);
  if (!ctx) throw new Error('usePharmacy must be used within PharmacyProvider');
  return ctx;
};

import {
  CheckCircle2,
  Clock,
  FileCheck2,
  MapPin,
  Package,
  RefreshCw,
  ShoppingBag,
  Truck,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { usePharmacy } from '../context/PharmacyContext';
import { backendApi } from '../services/apiClient';
import { formatINR } from '../utils/formatters';

const STATUS_BADGES = {
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  ACCEPTED: 'bg-blue-100 text-blue-800 border-blue-200',
  PRESCRIPTION_VERIFIED: 'bg-teal-100 text-teal-800 border-teal-200',
  PREPARING: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  READY_FOR_PICKUP: 'bg-purple-100 text-purple-800 border-purple-200',
  ASSIGNED_FOR_DELIVERY: 'bg-sky-100 text-sky-800 border-sky-200',
  PICKED_UP: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  OUT_FOR_DELIVERY: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  DELIVERED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
  REJECTED: 'bg-rose-100 text-rose-700 border-rose-200',
};

const NEXT_STEP_ACTIONS = {
  PENDING: { label: 'Accept Order', next: 'ACCEPTED', icon: CheckCircle2 },
  PLACED: { label: 'Accept Order', next: 'ACCEPTED', icon: CheckCircle2 },
  ACCEPTED: { label: 'Start Packing', next: 'PREPARING', icon: Package },
  PRESCRIPTION_VERIFIED: { label: 'Start Packing', next: 'PREPARING', icon: Package },
  CONFIRMED: { label: 'Start Packing', next: 'PREPARING', icon: Package },
  PREPARING: { label: 'Mark Packed', next: 'PACKED', icon: ShoppingBag },
  PACKED: { label: 'Dispatch (Out for Delivery)', next: 'OUT_FOR_DELIVERY', icon: Truck },
  READY_FOR_PICKUP: { label: 'Dispatch (Out for Delivery)', next: 'OUT_FOR_DELIVERY', icon: Truck },
  ASSIGNED_FOR_DELIVERY: { label: 'Dispatch (Out for Delivery)', next: 'OUT_FOR_DELIVERY', icon: Truck },
  PICKED_UP: { label: 'Dispatch (Out for Delivery)', next: 'OUT_FOR_DELIVERY', icon: Truck },
  OUT_FOR_DELIVERY: { label: 'Mark Delivered', next: 'DELIVERED', icon: CheckCircle2 },
};

const DELIVERY_STAFF_STORAGE_KEY = 'medipos_inhouse_delivery_staff_v1';

const STATUS_FILTER_OPTIONS = [
  'PENDING',
  'ACCEPTED',
  'PRESCRIPTION_VERIFIED',
  'PREPARING',
  'PACKED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'REJECTED',
];

function loadSavedDeliveryStaff() {
  try {
    const raw = localStorage.getItem(DELIVERY_STAFF_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        name: typeof parsed?.name === 'string' ? parsed.name : '',
        phone: typeof parsed?.phone === 'string' ? parsed.phone : '',
      };
    }
  } catch {
    // ignore malformed storage
  }
  return { name: '', phone: '' };
}

export default function QuickMedOrders() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const { checkBackendConnection } = usePharmacy();

  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [staffName, setStaffName] = useState(() => loadSavedDeliveryStaff().name);
  const [staffPhone, setStaffPhone] = useState(() => loadSavedDeliveryStaff().phone);

  const canManage = ['SUPER_ADMIN', 'ADMIN', 'PHARMACIST'].includes(user?.role);

  useEffect(() => {
    try {
      localStorage.setItem(
        DELIVERY_STAFF_STORAGE_KEY,
        JSON.stringify({ name: staffName, phone: staffPhone })
      );
    } catch {
      // ignore storage errors
    }
  }, [staffName, staffPhone]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await backendApi.getQuickMedOrders({
        status: statusFilter || undefined,
        page: 0,
        size: 30,
      });
      setOrders(res?.data?.content || []);
    } catch (err) {
      setError(err.message || 'Unable to load QuickMed online orders');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleTransition = async (order, nextStatus) => {
    setBusyId(order.id);
    try {
      const payload = { status: nextStatus };
      const trimmedName = staffName.trim();
      const trimmedPhone = staffPhone.trim();

      if (nextStatus === 'PACKED') {
        payload.note = 'Order packed & ready for pharmacy delivery';
      } else if (nextStatus === 'OUT_FOR_DELIVERY') {
        const riderName = trimmedName || order.deliveryAgentName || '';
        const riderPhone = trimmedPhone || order.deliveryAgentPhone || '';
        if (riderName) payload.deliveryAgentName = riderName;
        if (riderPhone) payload.deliveryAgentPhone = riderPhone;
        payload.note = riderName
          ? `Out for delivery with pharmacy delivery boy ${riderName}${riderPhone ? ` (${riderPhone})` : ''}`
          : 'Out for delivery with pharmacy delivery staff';
      } else if (nextStatus === 'DELIVERED') {
        const riderName = order.deliveryAgentName || trimmedName;
        payload.note = riderName
          ? `Delivered by ${riderName}`
          : 'Order delivered to customer';
      }

      await backendApi.updateQuickMedOrderStatus(order.id, payload);
      notify({
        title: `Order ${order.orderNumber}`,
        message: `Updated to ${nextStatus.replaceAll('_', ' ')}. Customer tracking updated.`,
        type: 'success',
      });
      await loadOrders();
      checkBackendConnection();
    } catch (err) {
      notify({ title: 'Update Failed', message: err.message, type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (order) => {
    const reason = window.prompt('Reason for rejecting this order (reserved stock will be released):', 'Out of stock / Invalid prescription');
    if (reason === null) return;
    setBusyId(order.id);
    try {
      await backendApi.updateQuickMedOrderStatus(order.id, { status: 'REJECTED', note: reason });
      notify({
        title: `Order Rejected`,
        message: `Reserved stock released${order.paymentStatus === 'PAID' ? ' and refund initiated' : ''}.`,
        type: 'info',
      });
      await loadOrders();
      checkBackendConnection();
    } catch (err) {
      notify({ title: 'Reject Failed', message: err.message, type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleVerifyRx = async (order, approved) => {
    if (!order.prescriptionId) return;
    const notes = window.prompt(
      approved ? 'Pharmacist approval note (optional):' : 'Reason for rejecting prescription:',
      approved ? 'Verified valid signed prescription' : 'Illegible or expired prescription'
    );
    if (notes === null) return;
    setBusyId(order.id);
    try {
      await backendApi.verifyQuickMedPrescription(order.prescriptionId, {
        status: approved ? 'APPROVED' : 'REJECTED',
        notes,
      });
      notify({
        title: approved ? 'Prescription Approved' : 'Prescription Rejected',
        message: approved
          ? 'Order moved to PRESCRIPTION VERIFIED and stock committed.'
          : 'Order rejected and reserved stock released.',
        type: approved ? 'success' : 'warning',
      });
      await loadOrders();
      checkBackendConnection();
    } catch (err) {
      notify({ title: 'Verification Failed', message: err.message, type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#0b1739] flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-blue-600" />
            QuickMed Customer Orders
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Orders share the exact same live MediPOS inventory &amp; batches. Accepting/verifying commits stock and generates a GST invoice.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="">All Statuses</option>
            {STATUS_FILTER_OPTIONS.map((s) => (
              <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={loadOrders}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* In-house pharmacy delivery boy details attached when dispatching orders */}
      {canManage && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center text-xs">
          <span className="font-bold text-slate-700 shrink-0 flex items-center gap-1.5">
            <Truck className="h-4 w-4 text-blue-600" /> Pharmacy Delivery Boy:
          </span>
          <input
            type="text"
            value={staffName}
            onChange={(e) => setStaffName(e.target.value)}
            placeholder="Delivery boy name (optional)"
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs flex-1 w-full sm:w-auto"
          />
          <input
            type="tel"
            value={staffPhone}
            onChange={(e) => setStaffPhone(e.target.value)}
            placeholder="Phone number (optional)"
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs flex-1 w-full sm:w-auto"
          />
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No QuickMed online orders found for this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isTerminal = ['DELIVERED', 'CANCELLED', 'REJECTED'].includes(order.status);
            const needsRxApproval = order.requiresPrescription && order.prescriptionStatus !== 'APPROVED';
            const nextAction = order.status === 'ACCEPTED' && needsRxApproval
              ? null
              : NEXT_STEP_ACTIONS[order.status];

            return (
              <div key={order.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[#0b1739]">{order.orderNumber}</span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_BADGES[order.status] || 'bg-slate-100'}`}>
                        {order.status.replaceAll('_', ' ')}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {order.paymentMode} • {order.paymentStatus}
                      </span>
                      {order.refundStatus && order.refundStatus !== 'NONE' && (
                        <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          Refund: {order.refundStatus}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {new Date(order.createdAt).toLocaleString()}</span>
                      <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {order.recipientName} ({order.recipientPhone}) — {order.deliveryAddress}</span>
                    </p>
                    {order.invoiceNumber && (
                      <p className="text-[11px] font-semibold text-emerald-700 mt-1">
                        Synced MediPOS Invoice: {order.invoiceNumber}
                      </p>
                    )}
                    {(order.deliveryAgentName || order.deliveryAgentPhone) && (
                      <p className="text-[11px] font-semibold text-sky-700 mt-1 flex items-center gap-1.5">
                        <Truck className="h-3.5 w-3.5" />
                        Pharmacy Delivery Boy: {order.deliveryAgentName || 'Assigned Staff'}
                        {order.deliveryAgentPhone ? ` (${order.deliveryAgentPhone})` : ''}
                      </p>
                    )}
                  </div>
                  <p className="text-lg font-extrabold text-[#0b1739]">{formatINR(order.totalAmount)}</p>
                </div>

                {/* Items */}
                <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
                  {order.items?.map((item, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>
                        <strong>{item.medicineName}</strong> × {item.quantity}
                        <span className="text-slate-400 ml-1">({item.batchNumber || 'FEFO'} • {item.schedule})</span>
                      </span>
                      <span className="font-semibold">{formatINR(item.lineTotal)}</span>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                {canManage && !isTerminal && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {order.prescriptionId && order.prescriptionStatus !== 'APPROVED' && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleVerifyRx(order, true)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 disabled:opacity-50"
                        >
                          <FileCheck2 className="h-3.5 w-3.5" /> Approve Prescription
                        </button>
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleVerifyRx(order, false)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject Rx
                        </button>
                      </>
                    )}

                    {nextAction && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleTransition(order, nextAction.next)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1739] px-4 py-2 text-xs font-bold text-white hover:bg-[#1a326d] disabled:opacity-50"
                      >
                        <nextAction.icon className="h-3.5 w-3.5 text-cyan-300" />
                        {nextAction.label}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleReject(order)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 ml-auto"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject Order
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

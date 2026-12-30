import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, FileText, MapPin, Phone, Store, Truck, XCircle } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime, formatINR, quickmedApi } from '../services/api';
import {
  getTimelineProgressPercent,
  getTimelineStepIndex,
  getTimelineSteps,
} from '../utils/orderTimeline';

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const confirmedBanner = searchParams.get('confirmed') === '1';

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = (silent = false) => {
    if (!silent) setLoading(true);
    quickmedApi
      .getOrderById(orderId)
      .then((res) => {
        if (res?.data) setOrder(res.data);
      })
      .catch((err) => {
        if (!silent) setError(err.message);
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadOrder();
  }, [orderId]);

  useEffect(() => {
    if (!order || ['DELIVERED', 'CANCELLED', 'REJECTED'].includes(order.status)) return undefined;
    const poll = setInterval(() => loadOrder(true), 10000);
    return () => clearInterval(poll);
  }, [orderId, order?.status]);

  const handleCancel = async () => {
    if (!window.confirm('Cancel this order? Reserved stock will be released back to the pharmacy.')) return;
    setCancelling(true);
    setError('');
    try {
      const res = await quickmedApi.cancelOrder(order.id, 'Cancelled by customer from QuickMed');
      setOrder(res?.data || order);
    } catch (err) {
      setError(err.message);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-4xl px-4 py-10"><div className="h-80 rounded-2xl bg-slate-200/70 animate-pulse" /></div>;
  }

  if (!order) {
    return <div className="mx-auto max-w-4xl px-4 py-10 text-sm text-rose-700">{error || 'Order not found.'}</div>;
  }

  const isFailed = order.status === 'CANCELLED' || order.status === 'REJECTED';
  const steps = getTimelineSteps(order);
  const currentIdx = getTimelineStepIndex(order, steps);
  const progressPercent = getTimelineProgressPercent(currentIdx, steps.length);
  const canCancel = !isFailed && !['PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.status);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link to="/orders" className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to My Orders
      </Link>

      {confirmedBanner && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-3 text-emerald-900">
          <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
          <div className="text-sm">
            <strong>Order confirmed and sent to {order.pharmacyName}!</strong>
            <p className="text-xs text-emerald-800">
              {order.requiresPrescription
                ? 'A pharmacist will verify your prescription before dispatch.'
                : 'Stock has been reserved in live MediPOS inventory.'}
            </p>
          </div>
        </div>
      )}

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900">{order.orderNumber}</h1>
              <StatusBadge status={order.status} />
            </div>
            <p className="text-xs text-slate-500 mt-1">Placed {formatDateTime(order.createdAt)}</p>
            {order.invoiceNumber && (
              <p className="text-xs font-semibold text-teal-700 mt-1">MediPOS Invoice: {order.invoiceNumber}</p>
            )}
          </div>
          {canCancel && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancel}
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>

        {/* Tracking Stepper */}
        {isFailed ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-center gap-2 text-sm text-rose-800">
            <XCircle className="h-5 w-5 shrink-0" />
            <span>Order {order.status.toLowerCase()}: {order.statusNote || 'No additional notes'}</span>
          </div>
        ) : (
          <div
            className="space-y-2 pt-2"
            role="progressbar"
            aria-label="Order progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
          >
            <div className={`grid grid-cols-2 ${steps.length === 6 ? 'sm:grid-cols-6' : 'sm:grid-cols-5'} gap-2`}>
              {steps.map((step, idx) => {
                const done = currentIdx >= idx;
                const isCurrent = currentIdx === idx && order.status !== 'DELIVERED';
                return (
                  <div key={step.key} className="space-y-1.5">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ease-out ${
                          done ? 'w-full bg-teal-600' : 'w-0 bg-teal-600'
                        } ${isCurrent ? 'animate-pulse' : ''}`}
                      />
                    </div>
                    <p
                      className={`text-[11px] transition-colors ${
                        isCurrent
                          ? 'font-bold text-teal-700'
                          : done
                            ? 'font-semibold text-teal-800'
                            : 'font-semibold text-slate-400'
                      }`}
                    >
                      {step.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {order.statusNote && !isFailed && (
          <p className="text-xs rounded-xl bg-slate-50 p-3 text-slate-600">
            Latest update: <strong>{order.statusNote}</strong>
          </p>
        )}

        {(order.deliveryAgentName || order.deliveryAgentPhone) && !isFailed && (
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 flex flex-wrap items-center justify-between gap-2 text-xs text-sky-900">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-sky-700 shrink-0" />
              <span>
                Pharmacy Delivery Boy: <strong>{order.deliveryAgentName || 'Assigned Staff'}</strong>
                {order.deliveryAgentPhone && (
                  <>
                    {' '}•{' '}
                    <a href={`tel:${order.deliveryAgentPhone}`} className="font-semibold underline hover:text-sky-700">
                      {order.deliveryAgentPhone}
                    </a>
                  </>
                )}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-sky-700">Direct from {order.pharmacyName}</span>
          </div>
        )}

        {/* Order Meta */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl bg-slate-50 p-4 space-y-1">
            <p className="font-bold text-slate-900 flex items-center gap-1.5"><Store className="h-4 w-4 text-teal-600" /> {order.pharmacyName}</p>
            <p className="text-slate-500">{order.pharmacyAddress}</p>
            <p className="text-slate-500 flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {order.pharmacyPhone}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 space-y-1">
            <p className="font-bold text-slate-900 flex items-center gap-1.5"><MapPin className="h-4 w-4 text-teal-600" /> {order.recipientName}</p>
            <p className="text-slate-500">{order.deliveryAddress}{order.deliveryCity ? `, ${order.deliveryCity}` : ''} {order.deliveryPostalCode ? `- ${order.deliveryPostalCode}` : ''}</p>
            <p className="text-slate-500">Phone: {order.recipientPhone} • Payment: {order.paymentMode} ({order.paymentStatus})</p>
          </div>
        </div>

        {order.prescriptionId && (
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <FileText className="h-4 w-4 text-amber-700" />
            Prescription #{order.prescriptionId}:
            <StatusBadge status={order.prescriptionStatus || 'PENDING_REVIEW'} />
          </div>
        )}

        {/* Items */}
        <div className="border-t border-slate-100 pt-4 space-y-2">
          <h2 className="text-sm font-bold text-slate-900">Ordered Items</h2>
          {order.items?.map((item, idx) => (
            <div key={idx} className="flex justify-between text-xs py-1.5 border-b border-slate-50">
              <div>
                <p className="font-semibold text-slate-900">{item.medicineName} × {item.quantity}</p>
                <p className="text-slate-400">{item.packSize} • Batch: {item.batchNumber || 'FEFO'} • GST {item.gstRate}%</p>
              </div>
              <p className="font-bold text-slate-900">{formatINR(item.lineTotal)}</p>
            </div>
          ))}
          <div className="pt-2 space-y-1 text-xs text-slate-600">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(order.subtotal)}</span></div>
            <div className="flex justify-between"><span>GST (included)</span><span>{formatINR(order.gstAmount)}</span></div>
            <div className="flex justify-between"><span>Delivery</span><span>{formatINR(order.deliveryFee)}</span></div>
            <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1">
              <span>Total</span><span>{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { CheckCircle2, PackageSearch, Store, Truck } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import DeliveryPulseScene from '../components/three/DeliveryPulseScene';
import { formatDateTime, formatINR, quickmedApi } from '../services/api';
import {
  TIMELINE_STEPS,
  getTimelineProgressPercent,
  getTimelineStepIndex,
  getTimelineSteps,
} from '../utils/orderTimeline';

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!orderNumber.trim()) return;
    setLoading(true);
    setError('');
    setOrder(null);
    try {
      const res = await quickmedApi.trackOrder(orderNumber.trim());
      setOrder(res?.data || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const steps = order ? getTimelineSteps(order) : TIMELINE_STEPS;
  const idx = order ? getTimelineStepIndex(order, steps) : -1;
  const progressPercent = getTimelineProgressPercent(idx, steps.length);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-7">
      {/* 3D Beacon Hero */}
      <section className="hero-mesh relative overflow-hidden rounded-3xl px-6 py-8 sm:px-9 text-white shadow-xl shadow-slate-900/15">
        <div className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-45" />
        <div className="relative grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
          <div className="sm:col-span-7 space-y-2.5 text-center sm:text-left">
            <div className="glass-dark inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold text-emerald-200">
              <PackageSearch className="h-3.5 w-3.5" /> Real-Time Order Status
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Track Your Order
            </h1>
            <p className="text-xs sm:text-sm text-slate-200/90">
              Enter your QuickMed order number to inspect live fulfillment and delivery progress.
            </p>
          </div>
          <div className="sm:col-span-5 h-[140px] sm:h-[160px] relative">
            <DeliveryPulseScene className="w-full h-full pointer-events-none" />
          </div>
        </div>
      </section>

      <form
        onSubmit={handleTrack}
        className="glass-light flex flex-col sm:flex-row gap-2 rounded-2xl p-2 shadow-sm"
      >
        <input
          type="text"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="QM-PHM-BLR-001-1001-XXXX"
          className="flex-1 rounded-xl bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500 px-7 py-3 text-sm font-bold text-white shadow-md shadow-teal-600/20 hover:brightness-110 active:scale-95 disabled:opacity-60 transition-all"
        >
          {loading ? 'Checking...' : 'Track'}
        </button>
      </form>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {order && (
        <div className="card-elevate rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-sm space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">{order.orderNumber}</h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                <Store className="h-3.5 w-3.5 text-teal-600" /> {order.pharmacyName} • {formatDateTime(order.createdAt)}
              </p>
            </div>
            <StatusBadge status={order.status} />
          </div>

          {order.status !== 'CANCELLED' && order.status !== 'REJECTED' && (
            <div
              className={`grid grid-cols-2 ${steps.length === 6 ? 'sm:grid-cols-6' : 'sm:grid-cols-5'} gap-2.5`}
              role="progressbar"
              aria-label="Order progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
            >
              {steps.map((s, i) => {
                const done = idx >= i;
                const current = idx === i && order.status !== 'DELIVERED';
                return (
                  <div
                    key={s.key}
                    className={`rounded-2xl border p-3 transition-all ${
                      current
                        ? 'border-teal-400 bg-gradient-to-br from-teal-50 to-emerald-50 shadow-xs'
                        : done
                          ? 'border-emerald-200 bg-emerald-50/60'
                          : 'border-slate-100 bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <span
                          className={`block h-full rounded-full bg-gradient-to-r from-teal-600 to-emerald-500 transition-all duration-500 ease-out ${
                            done ? 'w-full' : 'w-0'
                          } ${current ? 'animate-pulse' : ''}`}
                        />
                      </span>
                      {done && <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 ml-1.5 shrink-0" />}
                    </div>
                    <p className={`text-[10px] font-bold leading-tight ${done ? 'text-teal-900' : 'text-slate-400'}`}>
                      {s.label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {(order.deliveryAgentName || order.deliveryAgentPhone) &&
            order.status !== 'CANCELLED' &&
            order.status !== 'REJECTED' && (
              <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-sky-900">
                <span className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-sky-700 shrink-0" />
                  Pharmacy Delivery Boy: <strong>{order.deliveryAgentName || 'Assigned Staff'}</strong>
                  {order.deliveryAgentPhone && ` • ${order.deliveryAgentPhone}`}
                </span>
                <span className="text-[11px] font-semibold text-sky-700">Direct from {order.pharmacyName}</span>
              </div>
            )}

          {order.statusNote && (
            <p className="text-xs rounded-2xl bg-slate-50 border border-slate-100 p-3.5 text-slate-600">
              {order.statusNote}
            </p>
          )}

          <div className="text-xs text-slate-600 flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="font-medium">{order.items?.length || 0} item(s)</span>
            <strong className="font-display text-base text-slate-900">Total: {formatINR(order.totalAmount)}</strong>
          </div>
        </div>
      )}
    </div>
  );
}

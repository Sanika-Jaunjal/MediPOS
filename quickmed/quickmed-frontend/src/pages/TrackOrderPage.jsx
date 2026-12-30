import { useState } from 'react';
import { PackageSearch, Store, Truck } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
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
    <div className="mx-auto max-w-2xl px-4 py-12 space-y-6">
      <div className="text-center space-y-1.5">
        <PackageSearch className="mx-auto h-10 w-10 text-teal-600" />
        <h1 className="text-2xl font-extrabold text-slate-900">Track Your Order</h1>
        <p className="text-sm text-slate-500">Enter your QuickMed order number (e.g. QM-PHM-BLR-001-1001)</p>
      </div>

      <form onSubmit={handleTrack} className="flex gap-2">
        <input
          type="text"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="QM-PHM-BLR-001-1001"
          className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:border-teal-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-60"
        >
          {loading ? 'Checking...' : 'Track'}
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      )}

      {order && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">{order.orderNumber}</h2>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <Store className="h-3.5 w-3.5 text-teal-600" /> {order.pharmacyName} • {formatDateTime(order.createdAt)}
              </p>
            </div>
            <StatusBadge status={order.status} />
          </div>

          {order.status !== 'CANCELLED' && order.status !== 'REJECTED' && (
            <div
              className={`grid grid-cols-2 ${steps.length === 6 ? 'sm:grid-cols-6' : 'sm:grid-cols-5'} gap-2`}
              role="progressbar"
              aria-label="Order progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
            >
              {steps.map((s, i) => {
                const done = idx >= i;
                const isCurrent = idx === i && order.status !== 'DELIVERED';
                return (
                  <div key={s.key} className="space-y-1">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ease-out ${
                          done ? 'w-full bg-teal-600' : 'w-0 bg-teal-600'
                        } ${isCurrent ? 'animate-pulse' : ''}`}
                      />
                    </div>
                    <p
                      className={`text-[10px] transition-colors ${
                        isCurrent
                          ? 'font-bold text-teal-700'
                          : done
                            ? 'font-semibold text-teal-800'
                            : 'font-semibold text-slate-400'
                      }`}
                    >
                      {s.label}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {order.statusNote && (
            <p className="text-xs rounded-xl bg-slate-50 p-3 text-slate-600">{order.statusNote}</p>
          )}

          {(order.deliveryAgentName || order.deliveryAgentPhone) &&
            order.status !== 'CANCELLED' &&
            order.status !== 'REJECTED' && (
              <div className="rounded-xl border border-sky-200 bg-sky-50 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-sky-900">
                <span className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-sky-700 shrink-0" />
                  Pharmacy Delivery Boy: <strong>{order.deliveryAgentName || 'Assigned Staff'}</strong>
                  {order.deliveryAgentPhone && ` • ${order.deliveryAgentPhone}`}
                </span>
                <span className="text-[11px] font-semibold text-sky-700">Direct from {order.pharmacyName}</span>
              </div>
            )}
          <div className="text-xs text-slate-600 flex justify-between border-t border-slate-100 pt-3">
            <span>{order.items?.length || 0} item(s)</span>
            <strong className="text-slate-900">Total: {formatINR(order.totalAmount)}</strong>
          </div>
        </div>
      )}
    </div>
  );
}

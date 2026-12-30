import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { deliveryApi, formatDateTime, formatINR } from '../services/api';

export default function HistoryPage() {
  const { partner, refreshProfile } = useAuth();
  const [data, setData] = useState({ content: [], totalElements: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    refreshProfile().catch(() => {});
    deliveryApi.getHistory({ page: 0, size: 25 })
      .then((res) => setData(res?.data || { content: [], totalElements: 0 }))
      .finally(() => setLoading(false));
  }, [refreshProfile]);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-extrabold text-slate-900">Delivery History &amp; Performance</h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 mb-1" />
          <p className="text-2xl font-extrabold text-slate-900">{partner?.completedDeliveries ?? 0}</p>
          <p className="text-xs text-slate-500">Completed</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <Clock className="h-5 w-5 text-sky-600 mb-1" />
          <p className="text-2xl font-extrabold text-slate-900">{partner?.avgDeliveryMinutes ?? 0}m</p>
          <p className="text-xs text-slate-500">Avg Trip Time</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <Award className="h-5 w-5 text-amber-600 mb-1" />
          <p className="text-2xl font-extrabold text-slate-900">{partner?.rejectedAssignments ?? 0}</p>
          <p className="text-xs text-slate-500">Rejected</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <XCircle className="h-5 w-5 text-rose-600 mb-1" />
          <p className="text-2xl font-extrabold text-slate-900">{partner?.failedDeliveries ?? 0}</p>
          <p className="text-xs text-slate-500">Failed</p>
        </div>
      </div>

      {loading ? (
        <div className="h-40 rounded-2xl bg-slate-200/70 animate-pulse" />
      ) : data.content.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No completed or past deliveries yet.
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
          {data.content.map((h) => (
            <div key={h.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-slate-900">{h.orderNumber} — {h.pharmacyName}</p>
                <p className="text-slate-500">{h.status} • {formatDateTime(h.completedAt || h.assignedAt)}{h.reason ? ` • ${h.reason}` : ''}</p>
              </div>
              <span className="font-bold text-slate-900">{formatINR(h.totalAmount)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { ArrowRight, Package, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime, formatINR, quickmedApi } from '../services/api';

export default function OrdersPage() {
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    quickmedApi
      .getOrders({ page, size: 10 })
      .then((res) => {
        if (active) setData(res?.data || { content: [], totalElements: 0, totalPages: 0 });
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Orders</h1>
          <p className="text-sm text-slate-500">{data.totalElements} order(s) placed through QuickMed</p>
        </div>
        <Link to="/track" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          Track by Order Number
        </Link>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-slate-200/70 animate-pulse" />)}
        </div>
      ) : data.content.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <Package className="mx-auto h-10 w-10 text-slate-300" />
          <p className="text-sm text-slate-500">You haven&apos;t placed any orders yet.</p>
          <Link to="/medicines" className="inline-flex rounded-xl bg-teal-600 px-5 py-2 text-xs font-bold text-white">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {data.content.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="block rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-300 hover:shadow-md transition-all"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-slate-900">{order.orderNumber}</span>
                  <StatusBadge status={order.status} />
                </div>
                <span className="text-base font-extrabold text-slate-900">{formatINR(order.totalAmount)}</span>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Store className="h-3.5 w-3.5 text-teal-600" /> {order.pharmacyName} • {formatDateTime(order.createdAt)}
              </p>
              <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                <span>
                  {order.items?.length || 0} item(s): {order.items?.map((i) => `${i.medicineName} ×${i.quantity}`).slice(0, 3).join(', ')}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-teal-700 shrink-0">
                  Track <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40">
            Previous
          </button>
          <span className="text-xs text-slate-600">Page {page + 1} of {data.totalPages}</span>
          <button type="button" disabled={page + 1 >= data.totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40">
            Next
          </button>
        </div>
      )}
    </div>
  );
}

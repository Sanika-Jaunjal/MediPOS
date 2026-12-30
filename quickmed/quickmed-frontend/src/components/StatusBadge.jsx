const STYLE_MAP = {
  IN_STOCK: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  LOW_STOCK: 'bg-amber-50 text-amber-700 border-amber-200',
  OUT_OF_STOCK: 'bg-rose-50 text-rose-700 border-rose-200',
  PENDING_REVIEW: 'bg-amber-50 text-amber-700 border-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  PLACED: 'bg-blue-50 text-blue-700 border-blue-200',
  ACCEPTED: 'bg-blue-50 text-blue-700 border-blue-200',
  PRESCRIPTION_REVIEW: 'bg-amber-50 text-amber-700 border-amber-200',
  PRESCRIPTION_VERIFIED: 'bg-teal-50 text-teal-700 border-teal-200',
  CONFIRMED: 'bg-teal-50 text-teal-700 border-teal-200',
  PREPARING: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  READY_FOR_PICKUP: 'bg-purple-50 text-purple-700 border-purple-200',
  ASSIGNED_FOR_DELIVERY: 'bg-sky-50 text-sky-700 border-sky-200',
  PACKED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  PICKED_UP: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  OUT_FOR_DELIVERY: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
  VERIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function StatusBadge({ status, label }) {
  const cls = STYLE_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  const text = label || String(status || '').replaceAll('_', ' ');
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cls}`}>
      {text}
    </span>
  );
}

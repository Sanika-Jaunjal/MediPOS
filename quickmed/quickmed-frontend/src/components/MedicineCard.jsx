import { FileText, MapPin, ShoppingCart, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatINR } from '../services/api';
import StatusBadge from './StatusBadge';

export default function MedicineCard({ med, onAdd, adding }) {
  const outOfStock = med.availableStock <= 0;

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:shadow-md hover:border-teal-200 transition-all">
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <StatusBadge status={med.availabilityStatus} />
          {med.requiresPrescription ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
              <FileText className="h-3 w-3" /> Rx
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              OTC
            </span>
          )}
        </div>

        <Link
          to={`/pharmacies/${med.pharmacyId}/medicines/${med.id}`}
          className="block text-sm font-bold text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-2"
        >
          {med.name}
        </Link>
        <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">{med.genericName}</p>
        <p className="mt-1 text-[11px] text-slate-400">{med.packSize} • {med.manufacturer}</p>

        <Link
          to={`/pharmacies/${med.pharmacyId}`}
          className="mt-3 flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-teal-50 hover:text-teal-800"
        >
          <Store className="h-3.5 w-3.5 shrink-0 text-teal-600" />
          <span className="truncate">{med.pharmacyName}</span>
          {med.distanceKm != null && (
            <span className="ml-auto inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-500 shrink-0">
              <MapPin className="h-2.5 w-2.5" /> {med.distanceKm} km
            </span>
          )}
        </Link>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <div>
          <p className="text-base font-extrabold text-slate-900">{formatINR(med.mrp)}</p>
          <p className="text-[10px] text-slate-400">
            {outOfStock ? 'Unavailable' : `${med.availableStock} left`} • GST {med.gstRate}%
          </p>
        </div>
        <button
          type="button"
          disabled={outOfStock || adding}
          onClick={() => onAdd && onAdd(med)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          {adding ? 'Adding...' : 'Add'}
        </button>
      </div>
    </div>
  );
}

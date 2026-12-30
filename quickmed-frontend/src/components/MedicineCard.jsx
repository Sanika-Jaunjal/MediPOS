import { Clock, FileText, MapPin, Pill, ShoppingCart, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatINR } from '../services/api';
import StatusBadge from './StatusBadge';

function getAccentGradient(category = '', requiresPrescription = false) {
  const cat = String(category).toLowerCase();
  if (requiresPrescription) return 'from-amber-50 via-orange-50/70 to-white border-amber-100 text-amber-600';
  if (cat.includes('antibiotic')) return 'from-sky-50 via-cyan-50/70 to-white border-sky-100 text-sky-600';
  if (cat.includes('cardiac')) return 'from-rose-50 via-pink-50/70 to-white border-rose-100 text-rose-600';
  if (cat.includes('vitamin')) return 'from-emerald-50 via-green-50/70 to-white border-emerald-100 text-emerald-600';
  return 'from-teal-50 via-cyan-50/50 to-white border-teal-100 text-teal-600';
}

export default function MedicineCard({ med, onAdd, adding }) {
  const outOfStock = med.availableStock <= 0;
  const accent = getAccentGradient(med.category, med.requiresPrescription);

  return (
    <div className="card-elevate group flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white overflow-hidden shadow-xs">
      {/* Subtle 3D-feel product header banner */}
      <Link
        to={`/pharmacies/${med.pharmacyId}/medicines/${med.id}`}
        className={`relative flex items-center justify-between px-4 py-3.5 bg-gradient-to-br border-b ${accent}`}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-black/5 group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-300">
            <Pill className="h-5 w-5 -rotate-45" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            {med.category || 'Medicine'}
          </span>
        </div>
        {med.requiresPrescription ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 shadow-xs">
            <FileText className="h-3 w-3" /> Rx
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-white/90 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
            OTC
          </span>
        )}
      </Link>

      <div className="flex-1 p-4 flex flex-col justify-between">
        <div>
          <div className="mb-2">
            <StatusBadge status={med.availabilityStatus} />
          </div>

          <Link
            to={`/pharmacies/${med.pharmacyId}/medicines/${med.id}`}
            className="font-display block text-[15px] font-bold text-slate-900 group-hover:text-teal-700 transition-colors line-clamp-2 leading-snug"
          >
            {med.name}
          </Link>
          <p className="mt-1 text-xs text-slate-500 line-clamp-2">{med.genericName}</p>
          <p className="mt-1 text-[11px] font-medium text-slate-400">
            {med.packSize} • {med.manufacturer}
          </p>

          <Link
            to={`/pharmacies/${med.pharmacyId}`}
            className="mt-3 flex flex-col gap-1 rounded-2xl bg-slate-50/90 border border-slate-100 px-3 py-2 text-[11px] font-medium text-slate-600 hover:bg-teal-50/70 hover:border-teal-200/80 hover:text-teal-900 transition-colors"
          >
            <div className="flex items-center gap-1.5">
              <Store className="h-3.5 w-3.5 shrink-0 text-teal-600" />
              <span className="truncate font-semibold">{med.pharmacyName}</span>
              {med.distanceKm != null && (
                <span className="ml-auto inline-flex items-center gap-0.5 text-[10px] font-bold text-teal-700 shrink-0">
                  <MapPin className="h-2.5 w-2.5" />
                  {med.roadDistanceKm != null ? `${med.roadDistanceKm} km` : `${med.distanceKm} km`}
                </span>
              )}
            </div>
            {med.estimatedDeliveryMinutes != null && (
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <span className="inline-flex items-center gap-0.5 font-medium">
                  <Clock className="h-2.5 w-2.5 text-teal-500" /> ~{med.estimatedDeliveryMinutes} mins
                </span>
                <span>{med.distanceKm} km aerial</span>
              </div>
            )}
          </Link>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <p className="font-display text-lg font-extrabold text-slate-900 leading-none">
              {formatINR(med.mrp)}
            </p>
            <p className="mt-1 text-[10px] font-medium text-slate-400">
              {outOfStock ? 'Unavailable' : `${med.availableStock} left`} • GST {med.gstRate}%
            </p>
          </div>
          <button
            type="button"
            disabled={outOfStock || adding}
            onClick={() => onAdd && onAdd(med)}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-teal-600/20 hover:shadow-md hover:shadow-teal-600/30 hover:from-teal-500 hover:to-emerald-500 active:scale-95 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed transition-all"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {adding ? 'Adding...' : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
}

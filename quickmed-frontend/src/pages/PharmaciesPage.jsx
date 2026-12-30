import { useEffect, useState } from 'react';
import { ArrowRight, Clock, MapPin, Phone, Search, ShieldCheck, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import LocationModal from '../components/LocationModal';
import DeliveryPulseScene from '../components/three/DeliveryPulseScene';
import { useLocationContext } from '../context/LocationContext';
import { quickmedApi } from '../services/api';

export default function PharmaciesPage() {
  const { location } = useLocationContext();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [locOpen, setLocOpen] = useState(false);

  const radiusLimit = Math.min(6, location.radiusKm || 6);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    quickmedApi
      .getPharmacies({
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
        city: location.city || undefined,
        radiusKm: radiusLimit,
        query: query.trim() || undefined,
        page,
        size: 12,
      })
      .then((res) => { if (active) setData(res?.data || { content: [], totalElements: 0, totalPages: 0 }); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [location, query, page, radiusLimit]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-7">
      {/* Compact 3D Radar Banner */}
      <section className="hero-mesh relative overflow-hidden rounded-3xl px-6 py-7 sm:px-9 sm:py-8 text-white shadow-xl shadow-slate-900/15">
        <div className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-45" />
        <div className="relative grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-8 space-y-3">
            <span className="glass-dark inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Hyperlocal {radiusLimit} KM Discovery Radar
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Nearby MediPOS Pharmacies
            </h1>
            <p className="text-xs sm:text-sm text-slate-200/90 max-w-xl">
              Verified online stores within {radiusLimit} km Haversine radius ({loading ? '—' : data.totalElements} found) • {location.label}
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setLocOpen(true)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-teal-500/25 hover:brightness-110 active:scale-95 transition-all"
              >
                <MapPin className="h-4 w-4" /> Change Location
              </button>
            </div>
          </div>
          <div className="md:col-span-4 h-[150px] sm:h-[175px] relative">
            <DeliveryPulseScene className="w-full h-full pointer-events-none" />
          </div>
        </div>
      </section>

      <div className="glass-light rounded-2xl p-2 max-w-lg shadow-xs">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(0); }}
            placeholder="Search pharmacy name, area, city..."
            className="w-full rounded-xl bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>
      </div>

      {error && <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 rounded-3xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : data.content.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No verified online pharmacies found within the {radiusLimit} km eligibility radius for this location.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.content.map((p) => (
            <Link
              key={p.id}
              to={`/pharmacies/${p.id}`}
              className="group card-elevate rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs hover:border-teal-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Online Now
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> {p.drugLicenseNumber || 'Verified'}
                  </span>
                </div>
                <h2 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50 border border-teal-100 text-teal-700 group-hover:from-teal-600 group-hover:to-emerald-500 group-hover:text-white transition-all">
                    <Store className="h-4 w-4" />
                  </span>
                  <span>{p.name}</span>
                </h2>
                <p className="mt-2.5 text-xs text-slate-500 flex items-start gap-1.5 leading-relaxed">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                  <span>{p.address}{p.city ? `, ${p.city}` : ''}{p.postalCode ? ` - ${p.postalCode}` : ''}</span>
                </p>
                <p className="mt-1.5 text-xs text-slate-500 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" /> {p.openingHours || 'Open Daily'}
                </p>
                {p.distanceKm != null && (
                  <div className="mt-3 rounded-2xl bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-100 px-3 py-2 text-[11px] text-teal-900 flex items-center justify-between">
                    <span><strong>{p.roadDistanceKm} km</strong> road ({p.distanceKm} km aerial)</span>
                    <span className="font-extrabold">~{p.estimatedDeliveryMinutes} mins</span>
                  </div>
                )}
              </div>
              <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-slate-600">
                  <Phone className="h-3.5 w-3.5" /> {p.phone}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-teal-700 group-hover:translate-x-0.5 transition-transform">
                  {p.distanceSource === 'OSRM_ROAD' ? 'OSRM Routed' : 'Browse Store'} <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <LocationModal open={locOpen} onClose={() => setLocOpen(false)} />
    </div>
  );
}

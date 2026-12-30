import { useEffect, useState } from 'react';
import { Clock, MapPin, Phone, Search, ShieldCheck, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import LocationModal from '../components/LocationModal';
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

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    quickmedApi
      .getPharmacies({
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
        city: location.city || undefined,
        radiusKm: location.radiusKm || 25,
        query: query.trim() || undefined,
        page,
        size: 12,
      })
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
  }, [location, query, page]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Nearby MediPOS Pharmacies</h1>
          <p className="text-sm text-slate-500">
            Showing verified, online stores ({data.totalElements} found) • Location: {location.label}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLocOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100"
        >
          <MapPin className="h-4 w-4" /> Change Location
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
          placeholder="Search pharmacy name, area, city..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm focus:border-teal-500 focus:outline-none"
        />
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : data.content.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No matching online verified pharmacies found. Try widening your search radius.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.content.map((p) => (
            <Link
              key={p.id}
              to={`/pharmacies/${p.id}`}
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-300 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Online Now
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> {p.drugLicenseNumber || 'Verified'}
                  </span>
                </div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Store className="h-4 w-4 text-teal-600 shrink-0" />
                  <span>{p.name}</span>
                </h2>
                <p className="mt-1 text-xs text-slate-500 flex items-start gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                  <span>{p.address}{p.city ? `, ${p.city}` : ''}{p.postalCode ? ` - ${p.postalCode}` : ''}</span>
                </p>
                <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" /> {p.openingHours || 'Open Daily'}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-slate-600"><Phone className="h-3.5 w-3.5" /> {p.phone}</span>
                {p.distanceKm != null ? (
                  <span className="font-bold text-teal-700">{p.distanceKm} km</span>
                ) : (
                  <span className="font-semibold text-teal-700">Browse Store →</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      {data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-slate-600">
            Page {page + 1} of {data.totalPages}
          </span>
          <button
            type="button"
            disabled={page + 1 >= data.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      <LocationModal open={locOpen} onClose={() => setLocOpen(false)} />
    </div>
  );
}

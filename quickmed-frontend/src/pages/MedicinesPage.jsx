import { useEffect, useState } from 'react';
import { AlertCircle, Filter, Search, Sparkles } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MedicineCard from '../components/MedicineCard';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLocationContext } from '../context/LocationContext';
import { quickmedApi } from '../services/api';

export default function MedicinesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { location } = useLocationContext();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const [query, setQuery] = useState(searchParams.get('query') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [schedule, setSchedule] = useState('');
  const [requestedQty, setRequestedQty] = useState(1);
  const [sortBy, setSortBy] = useState('smart');
  const [maxDistanceKm, setMaxDistanceKm] = useState(6);
  const [maxPrice, setMaxPrice] = useState('');
  const [maxDeliveryMinutes, setMaxDeliveryMinutes] = useState('');
  const [inStockOnly, setInStockOnly] = useState(true);
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(0);
  const [discovery, setDiscovery] = useState({ results: { content: [], totalElements: 0, totalPages: 0 }, alternatives: [], message: '', maxRadiusKm: 6 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingId, setAddingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    quickmedApi.getCategories().then((r) => setCategories(r?.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setQuery(searchParams.get('query') || '');
    setCategory(searchParams.get('category') || '');
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    quickmedApi
      .discoverMedicines({
        query: query.trim() || undefined,
        category: category || undefined,
        schedule: schedule || undefined,
        requestedQty: Math.max(1, Number(requestedQty) || 1),
        maxDistanceKm: Math.min(6, Number(maxDistanceKm) || 6),
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        maxDeliveryMinutes: maxDeliveryMinutes ? Number(maxDeliveryMinutes) : undefined,
        sortBy,
        inStockOnly,
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
        page,
        size: 12,
      })
      .then((res) => {
        if (active && res?.data) setDiscovery(res.data);
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query, category, schedule, requestedQty, maxDistanceKm, maxPrice, maxDeliveryMinutes, sortBy, inStockOnly, location, page]);

  const handleAdd = async (med) => {
    if (!isAuthenticated) { navigate('/login'); return; }
    setAddingId(med.id);
    setFeedback(null);
    const qty = Math.max(1, Number(requestedQty) || 1);
    try {
      await addItem(med.id, qty, false);
      setFeedback({ type: 'success', text: `Added ${qty} × ${med.name} from ${med.pharmacyName} to cart.` });
    } catch (err) {
      if (err.status === 409 && window.confirm(`${err.message}\n\nClear cart and add ${med.name} from ${med.pharmacyName}?`)) {
        await addItem(med.id, qty, true);
        setFeedback({ type: 'success', text: `Cart switched to ${med.pharmacyName}.` });
      } else {
        setFeedback({ type: 'error', text: err.message });
      }
    } finally {
      setAddingId(null);
    }
  };

  const applyQuery = (nextQ, nextCat) => {
    const params = {};
    if (nextQ.trim()) params.query = nextQ.trim();
    if (nextCat) params.category = nextCat;
    setSearchParams(params);
    setPage(0);
  };

  const results = discovery.results || { content: [], totalElements: 0, totalPages: 0 };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-100 px-3 py-1 text-[11px] font-bold text-teal-800 mb-2">
            <Sparkles className="h-3.5 w-3.5" /> Live Inventory Discovery
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Smart Medicine Discovery
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Live stock within max 6 km eligibility radius • Sorted by availability, distance &amp; road ETA ({results.totalElements} match(es))
          </p>
        </div>
      </div>

      {/* Frosted Glass Filters */}
      <div className="glass-light rounded-3xl p-4 sm:p-5 shadow-sm space-y-3.5">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => { setQuery(e.target.value); applyQuery(e.target.value, category); }}
              placeholder="Search medicine name, generic salt, manufacturer..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15 focus:outline-none transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Filter className="h-4 w-4 text-teal-600 hidden sm:block" />
            <label className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700">
              Qty:
              <input
                type="number"
                min={1}
                max={99}
                value={requestedQty}
                onChange={(e) => { setRequestedQty(Math.max(1, Number(e.target.value) || 1)); setPage(0); }}
                className="w-12 bg-slate-50 rounded-lg border border-slate-200 px-1 py-0.5 text-center font-bold focus:outline-none"
              />
            </label>
            <select
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value); setPage(0); }}
              className="rounded-2xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700 focus:border-teal-500 focus:outline-none"
            >
              <option value="smart">Smart Sort (Best)</option>
              <option value="distance">Nearest Road Distance</option>
              <option value="eta">Fastest ETA</option>
              <option value="price">Lowest Price</option>
            </select>
            <select
              value={maxDistanceKm}
              onChange={(e) => { setMaxDistanceKm(Number(e.target.value)); setPage(0); }}
              className="rounded-2xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700 focus:border-teal-500 focus:outline-none"
            >
              <option value={2}>≤ 2 km</option>
              <option value={4}>≤ 4 km</option>
              <option value={6}>≤ 6 km (Max)</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); applyQuery(query, e.target.value); }}
            className="rounded-2xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700 focus:border-teal-500 focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            value={schedule}
            onChange={(e) => { setSchedule(e.target.value); setPage(0); }}
            className="rounded-2xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700 focus:border-teal-500 focus:outline-none"
          >
            <option value="">All Schedules</option>
            <option value="OTC">OTC Only</option>
            <option value="Schedule H">Schedule H (Rx)</option>
          </select>
          <input
            type="number"
            placeholder="Max ₹ Price"
            value={maxPrice}
            onChange={(e) => { setMaxPrice(e.target.value); setPage(0); }}
            className="w-28 rounded-2xl border border-slate-200 bg-white px-3 py-2 focus:border-teal-500 focus:outline-none"
          />
          <input
            type="number"
            placeholder="Max ETA (min)"
            value={maxDeliveryMinutes}
            onChange={(e) => { setMaxDeliveryMinutes(e.target.value); setPage(0); }}
            className="w-32 rounded-2xl border border-slate-200 bg-white px-3 py-2 focus:border-teal-500 focus:outline-none"
          />
          <label className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 font-semibold text-slate-700 cursor-pointer hover:border-teal-300 transition-colors">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => { setInStockOnly(e.target.checked); setPage(0); }}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            Sufficient Stock Only
          </label>
        </div>
      </div>

      {feedback && (
        <div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${feedback.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
          {feedback.text}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-72 rounded-3xl bg-slate-200/70 animate-pulse" />)}
        </div>
      ) : results.content.length === 0 ? (
        <div className="space-y-6">
          <div className="rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50/70 p-6 flex items-start gap-3.5 text-amber-900 shadow-xs">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="text-sm">
              <strong className="font-display">No exact in-radius pharmacy match found</strong>
              <p className="text-xs text-amber-800 mt-1">{discovery.message}</p>
            </div>
          </div>

          {discovery.alternatives?.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-extrabold text-slate-900">Nearby / Equivalent Alternatives</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {discovery.alternatives.map((m) => (
                  <MedicineCard key={`alt-${m.pharmacyId}-${m.id}`} med={m} onAdd={handleAdd} adding={addingId === m.id} />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {results.content.map((m) => (
            <MedicineCard key={`${m.pharmacyId}-${m.id}`} med={m} onAdd={handleAdd} adding={addingId === m.id} />
          ))}
        </div>
      )}

      {results.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            Previous
          </button>
          <span className="text-xs font-semibold text-slate-600">
            Page {page + 1} of {results.totalPages}
          </span>
          <button
            type="button"
            disabled={page + 1 >= results.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Filter, Search } from 'lucide-react';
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
  const [inStockOnly, setInStockOnly] = useState(false);
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0 });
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
      .searchMedicines({
        query: query.trim() || undefined,
        category: category || undefined,
        schedule: schedule || undefined,
        inStockOnly,
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
        radiusKm: location.radiusKm || 50,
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
  }, [query, category, schedule, inStockOnly, location, page]);

  const handleAdd = async (med) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setAddingId(med.id);
    setFeedback(null);
    try {
      await addItem(med.id, 1, false);
      setFeedback({ type: 'success', text: `Added ${med.name} to cart.` });
    } catch (err) {
      if (err.status === 409 && window.confirm(`${err.message}\n\nClear cart and add ${med.name} from ${med.pharmacyName}?`)) {
        await addItem(med.id, 1, true);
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

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Medicine Catalogue</h1>
        <p className="text-sm text-slate-500">
          Live prices &amp; stock across connected MediPOS pharmacies ({data.totalElements} listings)
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              applyQuery(e.target.value, category);
            }}
            placeholder="Search by medicine name, generic salt, manufacturer..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400 hidden sm:block" />
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              applyQuery(query, e.target.value);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={schedule}
            onChange={(e) => {
              setSchedule(e.target.value);
              setPage(0);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="">All Types</option>
            <option value="OTC">OTC Only</option>
            <option value="Schedule H">Schedule H (Rx)</option>
          </select>
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => {
                setInStockOnly(e.target.checked);
                setPage(0);
              }}
              className="rounded border-slate-300 text-teal-600"
            />
            In Stock
          </label>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : data.content.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No medicines matched your search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.content.map((m) => (
            <MedicineCard key={`${m.pharmacyId}-${m.id}`} med={m} onAdd={handleAdd} adding={addingId === m.id} />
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
          <span className="text-xs text-slate-600">Page {page + 1} of {data.totalPages}</span>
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
    </div>
  );
}

import { useEffect, useState } from 'react';
import { ArrowLeft, Clock, MapPin, Phone, Search, ShieldCheck, Store } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import MedicineCard from '../components/MedicineCard';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLocationContext } from '../context/LocationContext';
import { quickmedApi } from '../services/api';

export default function PharmacyDetailPage() {
  const { pharmacyId } = useParams();
  const { location } = useLocationContext();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const [pharmacy, setPharmacy] = useState(null);
  const [medsData, setMedsData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [query, setQuery] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingId, setAddingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      quickmedApi.getPharmacy(pharmacyId, {
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
      }),
      quickmedApi.getPharmacyMedicines(pharmacyId, {
        query: query.trim() || undefined,
        inStockOnly,
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
        page,
        size: 12,
      }),
    ])
      .then(([pRes, mRes]) => {
        if (!active) return;
        setPharmacy(pRes?.data || null);
        setMedsData(mRes?.data || { content: [], totalElements: 0, totalPages: 0 });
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
  }, [pharmacyId, query, inStockOnly, page, location.lat, location.lng]);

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
      if (err.status === 409 && window.confirm(`${err.message}\n\nClear cart and switch to this pharmacy?`)) {
        await addItem(med.id, 1, true);
        setFeedback({ type: 'success', text: `Cart updated with ${med.name}.` });
      } else {
        setFeedback({ type: 'error', text: err.message });
      }
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link to="/pharmacies" className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Pharmacies
      </Link>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      )}

      {pharmacy && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                Online &amp; Accepting Orders
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                <ShieldCheck className="h-3.5 w-3.5" /> License: {pharmacy.drugLicenseNumber || 'Verified'}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
              <Store className="h-6 w-6 text-teal-600" /> {pharmacy.name}
            </h1>
            <p className="text-sm text-slate-500 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-400" />
              {pharmacy.address}{pharmacy.city ? `, ${pharmacy.city}` : ''}{pharmacy.postalCode ? ` - ${pharmacy.postalCode}` : ''}
            </p>
            <div className="flex flex-wrap gap-4 text-xs text-slate-600 pt-1">
              <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-teal-600" /> {pharmacy.phone}</span>
              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-teal-600" /> {pharmacy.openingHours}</span>
              {pharmacy.distanceKm != null && <span className="font-semibold text-teal-700">{pharmacy.distanceKm} km away</span>}
            </div>
          </div>
          <Link
            to="/prescriptions"
            className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            Upload Prescription
          </Link>
        </div>
      )}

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

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Search medicines inside this pharmacy..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm focus:border-teal-500 focus:outline-none"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setPage(0);
            }}
            className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          In Stock Only
        </label>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : medsData.content.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No medicines found in this pharmacy for your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {medsData.content.map((m) => (
            <MedicineCard key={m.id} med={m} onAdd={handleAdd} adding={addingId === m.id} />
          ))}
        </div>
      )}

      {medsData.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-slate-600">Page {page + 1} of {medsData.totalPages}</span>
          <button
            type="button"
            disabled={page + 1 >= medsData.totalPages}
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

import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  FileText,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Store,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLocationContext } from '../context/LocationContext';
import { formatDate, formatINR, quickmedApi } from '../services/api';

export default function ProductDetailPage() {
  const { pharmacyId, medicineId } = useParams();
  const { location } = useLocationContext();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const [med, setMed] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    quickmedApi
      .getMedicineDetails(pharmacyId, medicineId, {
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
      })
      .then((res) => {
        if (active) setMed(res?.data || null);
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
  }, [pharmacyId, medicineId, location.lat, location.lng]);

  const handleAdd = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setAdding(true);
    setFeedback(null);
    try {
      await addItem(med.id, qty, false);
      setFeedback({ type: 'success', text: `Added ${qty} × ${med.name} to your cart.` });
    } catch (err) {
      if (err.status === 409 && window.confirm(`${err.message}\n\nClear cart and add from ${med.pharmacyName}?`)) {
        await addItem(med.id, qty, true);
        setFeedback({ type: 'success', text: `Cart switched to ${med.pharmacyName}.` });
      } else {
        setFeedback({ type: 'error', text: err.message });
      }
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="h-80 rounded-2xl bg-slate-200/70 animate-pulse" />
      </div>
    );
  }

  if (error || !med) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 space-y-4">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error || 'Medicine not found.'}
        </div>
        <Link to="/medicines" className="text-sm font-semibold text-teal-700 hover:underline">
          ← Browse Medicines
        </Link>
      </div>
    );
  }

  const outOfStock = med.availableStock <= 0;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link to={`/pharmacies/${med.pharmacyId}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to {med.pharmacyName}
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Product Card */}
        <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={med.availabilityStatus} />
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
              {med.category}
            </span>
            {med.requiresPrescription && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                <FileText className="h-3.5 w-3.5" /> Prescription Required ({med.schedule})
              </span>
            )}
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{med.name}</h1>
            <p className="mt-1 text-sm text-slate-600">{med.genericName}</p>
            <p className="mt-1 text-xs text-slate-400">
              Manufacturer: <span className="text-slate-600 font-medium">{med.manufacturer}</span> • Pack: {med.packSize}
            </p>
          </div>

          {med.requiresPrescription && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
              <FileText className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Licensed pharmacist verification required</p>
                <p className="mt-0.5 text-amber-800">
                  You&apos;ll need to attach a valid prescription during checkout. Once approved by {med.pharmacyName}, your order proceeds to dispatch.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 p-3">
              <span className="text-slate-400 block">Live Available Stock</span>
              <span className="text-sm font-bold text-slate-900">{med.availableStock} units</span>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <span className="text-slate-400 block">GST Included</span>
              <span className="text-sm font-bold text-slate-900">{med.gstRate}%</span>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <span className="text-slate-400 flex items-center gap-1"><Calendar className="h-3 w-3" /> Earliest Expiry</span>
              <span className="text-sm font-bold text-slate-900">{formatDate(med.nearestExpiryDate)}</span>
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {feedback.text}{' '}
              {feedback.type === 'success' && (
                <Link to="/cart" className="underline ml-1">View Cart →</Link>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400">Pharmacy MRP (incl. taxes)</p>
              <p className="text-3xl font-extrabold text-slate-900">{formatINR(med.mrp)}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-slate-600 hover:bg-slate-50"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, med.availableStock), q + 1))}
                  className="p-2.5 text-slate-600 hover:bg-slate-50"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                disabled={outOfStock || adding}
                onClick={handleAdd}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 transition-colors"
              >
                <ShoppingCart className="h-4 w-4" />
                {outOfStock ? 'Out of Stock' : adding ? 'Adding...' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>

        {/* Fulfilling Pharmacy Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 h-fit">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700">
            <ShieldCheck className="h-4 w-4" /> Fulfilled By
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Store className="h-5 w-5 text-teal-600 shrink-0" />
              <span>{med.pharmacyName}</span>
            </h2>
            <p className="mt-2 text-xs text-slate-500 flex items-start gap-1.5">
              <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
              <span>{med.pharmacyAddress}{med.pharmacyCity ? `, ${med.pharmacyCity}` : ''}</span>
            </p>
            <p className="mt-1.5 text-xs text-slate-500 flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-slate-400" /> {med.pharmacyPhone}
            </p>
            {med.distanceKm != null && (
              <p className="mt-2 text-xs font-semibold text-teal-700">{med.distanceKm} km from your location</p>
            )}
          </div>
          <Link
            to={`/pharmacies/${med.pharmacyId}`}
            className="block w-full rounded-xl border border-slate-200 py-2.5 text-center text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            View All Store Medicines
          </Link>
        </div>
      </div>
    </div>
  );
}

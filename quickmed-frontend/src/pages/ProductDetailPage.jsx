import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  FileText,
  MapPin,
  Minus,
  Phone,
  Plus,
  Rotate3d,
  ShieldCheck,
  ShoppingCart,
  Store,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import MedicineShowcase3D from '../components/three/MedicineShowcase3D';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLocationContext } from '../context/LocationContext';
import { formatDate, formatINR, quickmedApi } from '../services/api';

function stageGradient(category = '', requiresPrescription = false) {
  const cat = String(category).toLowerCase();
  if (requiresPrescription) return 'from-amber-50 via-orange-50/70 to-amber-100/60 border-amber-200/70';
  if (cat.includes('antibiotic')) return 'from-sky-50 via-cyan-50/70 to-sky-100/60 border-sky-200/70';
  if (cat.includes('cardiac')) return 'from-rose-50 via-pink-50/70 to-rose-100/60 border-rose-200/70';
  if (cat.includes('vitamin')) return 'from-emerald-50 via-green-50/70 to-lime-100/60 border-emerald-200/70';
  return 'from-teal-50 via-cyan-50/60 to-emerald-100/60 border-teal-200/70';
}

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
    quickmedApi.getMedicineDetails(pharmacyId, medicineId, { lat: location.lat ?? undefined, lng: location.lng ?? undefined })
      .then((res) => { if (active) setMed(res?.data || null); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [pharmacyId, medicineId, location.lat, location.lng]);

  const handleAdd = async () => {
    if (!isAuthenticated) { navigate('/login'); return; }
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
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        <div className="h-[420px] rounded-3xl bg-slate-200/70 animate-pulse" />
      </div>
    );
  }
  if (error || !med) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-medium text-rose-700">
          {error || 'Medicine not found.'}
        </div>
      </div>
    );
  }

  const outOfStock = med.availableStock <= 0;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <Link
        to={`/pharmacies/${med.pharmacyId}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-white px-3.5 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-50 transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to {med.pharmacyName}
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Product Card with 3D Showcase */}
        <div className="lg:col-span-8 rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-sm space-y-6">
          {/* Interactive 3D Stage */}
          <div className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br ${stageGradient(med.category, med.requiresPrescription)}`}>
            <div className="h-[240px] sm:h-[290px] w-full">
              <MedicineShowcase3D
                category={med.category}
                requiresPrescription={med.requiresPrescription}
                showHint={false}
                className="w-full h-full"
              />
            </div>
            <div className="pointer-events-none absolute top-3.5 left-3.5 flex flex-wrap items-center gap-2">
              <StatusBadge status={med.availabilityStatus} />
              <span className="rounded-full bg-white/85 backdrop-blur-sm border border-slate-200/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                {med.category}
              </span>
            </div>
            <div className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
              <Rotate3d className="h-3.5 w-3.5 text-teal-300" /> Drag to rotate 3D
            </div>
          </div>

          <div className="space-y-2">
            {med.requiresPrescription && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-bold text-amber-800">
                <FileText className="h-3.5 w-3.5" /> Prescription Required ({med.schedule})
              </span>
            )}
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              {med.name}
            </h1>
            <p className="text-sm font-medium text-slate-600">{med.genericName}</p>
            <p className="text-xs text-slate-400">
              Manufacturer: <span className="text-slate-700 font-semibold">{med.manufacturer}</span> • Pack: {med.packSize}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/90 p-3.5">
              <span className="text-slate-400 block">Live Available Stock</span>
              <span className="font-display text-base font-extrabold text-slate-900">{med.availableStock} units</span>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/90 p-3.5">
              <span className="text-slate-400 block">GST Included</span>
              <span className="font-display text-base font-extrabold text-slate-900">{med.gstRate}%</span>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/90 p-3.5 col-span-2 sm:col-span-1">
              <span className="text-slate-400 flex items-center gap-1">
                <Calendar className="h-3 w-3" /> Earliest Expiry
              </span>
              <span className="font-display text-base font-extrabold text-slate-900">{formatDate(med.nearestExpiryDate)}</span>
            </div>
          </div>

          {feedback && (
            <div className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${feedback.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
              {feedback.text}{' '}
              {feedback.type === 'success' && <Link to="/cart" className="underline ml-1">View Cart →</Link>}
            </div>
          )}

          <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-400">Pharmacy MRP (incl. taxes)</p>
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">{formatINR(med.mrp)}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-2xl border border-slate-200 bg-slate-50/70 p-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="rounded-xl p-2 text-slate-700 hover:bg-white transition-colors"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-extrabold text-slate-900">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, med.availableStock), q + 1))}
                  className="rounded-xl p-2 text-slate-700 hover:bg-white transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                disabled={outOfStock || adding}
                onClick={handleAdd}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-600/25 hover:brightness-110 active:scale-95 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none transition-all"
              >
                <ShoppingCart className="h-4 w-4" />
                {outOfStock ? 'Out of Stock' : adding ? 'Adding...' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>

        {/* Fulfilling Pharmacy Card */}
        <div className="lg:col-span-4 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm space-y-5 h-fit sticky top-24">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 border border-teal-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-800">
            <ShieldCheck className="h-3.5 w-3.5" /> Fulfilled By
          </div>
          <div className="space-y-3">
            <h2 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-500 text-white shadow-md shadow-teal-600/20">
                <Store className="h-5 w-5" />
              </span>
              <span>{med.pharmacyName}</span>
            </h2>
            <p className="text-xs text-slate-500 flex items-start gap-2 leading-relaxed">
              <MapPin className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
              <span>{med.pharmacyAddress}{med.pharmacyCity ? `, ${med.pharmacyCity}` : ''}</span>
            </p>
            <p className="text-xs text-slate-500 flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-teal-600" /> {med.pharmacyPhone}
            </p>
            {med.roadDistanceKm != null && (
              <div className="rounded-2xl bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-100 p-3.5 text-xs">
                <p className="font-bold text-teal-900">{med.roadDistanceKm} km road distance</p>
                <p className="text-teal-700 mt-0.5">
                  {med.distanceKm} km aerial • ETA ~{med.estimatedDeliveryMinutes} mins
                </p>
              </div>
            )}
          </div>
          <Link
            to={`/pharmacies/${med.pharmacyId}`}
            className="block w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 text-center text-xs font-bold text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 transition-colors"
          >
            View All Store Medicines
          </Link>
        </div>
      </div>
    </div>
  );
}

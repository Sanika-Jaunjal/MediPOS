import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Clock,
  FileText,
  LocateFixed,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  UploadCloud,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import LocationModal from '../components/LocationModal';
import MedicineCard from '../components/MedicineCard';
import HeroMedScene from '../components/three/HeroMedScene';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLocationContext } from '../context/LocationContext';
import { quickmedApi } from '../services/api';

export default function HomePage() {
  const { location } = useLocationContext();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [locOpen, setLocOpen] = useState(false);
  const [pharmacies, setPharmacies] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingId, setAddingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      quickmedApi.getPharmacies({
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
        city: location.city || undefined,
        radiusKm: Math.min(6, location.radiusKm || 6),
        size: 6,
      }),
      quickmedApi.discoverMedicines({
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
        inStockOnly: true,
        sortBy: 'smart',
        size: 8,
      }),
      quickmedApi.getCategories().catch(() => ({ data: [] })),
    ])
      .then(([pRes, mRes, cRes]) => {
        if (!active) return;
        setPharmacies(pRes?.data?.content || []);
        setMedicines(mRes?.data?.results?.content || []);
        setCategories(cRes?.data || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [location.lat, location.lng, location.city, location.radiusKm]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/medicines?query=${encodeURIComponent(query.trim())}` : '/medicines');
  };

  const handleAdd = async (med) => {
    if (!isAuthenticated) { navigate('/login'); return; }
    setAddingId(med.id);
    setFeedback(null);
    try {
      await addItem(med.id, 1, false);
      setFeedback({ type: 'success', text: `Added ${med.name} from ${med.pharmacyName} to cart.` });
    } catch (err) {
      if (err.status === 409 && window.confirm(`${err.message}\n\nClear cart and add ${med.name} instead?`)) {
        await addItem(med.id, 1, true);
        setFeedback({ type: 'success', text: `Switched cart to ${med.pharmacyName} and added ${med.name}.` });
      } else {
        setFeedback({ type: 'error', text: err.message });
      }
    } finally {
      setAddingId(null);
    }
  };

  const radiusLimit = Math.min(6, location.radiusKm || 6);

  return (
    <div className="space-y-12 pb-14">
      {/* Immersive 3D Hero */}
      <section className="hero-mesh relative overflow-hidden text-white">
        <div className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -top-24 -right-20 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-sky-400/15 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
            {/* Left Copy & Search */}
            <div className="lg:col-span-7 space-y-6 animate-fade-up">
              <div className="glass-dark inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-teal-100 shadow-lg shadow-slate-950/20">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Verified Pharmacies Within {radiusLimit} KM • Live MediPOS Inventory
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08]">
                Medicines delivered from{' '}
                <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-sky-300 bg-clip-text text-transparent">
                  trusted pharmacies
                </span>{' '}
                near you.
              </h1>

              <p className="max-w-xl text-sm sm:text-base text-slate-200/90 leading-relaxed">
                Real-time batch availability, road-routed ETA, and pharmacist-verified prescription fulfillment synced directly with live MediPOS stores.
              </p>

              <form
                onSubmit={handleSearch}
                className="flex flex-col sm:flex-row gap-2 rounded-2xl bg-white/95 backdrop-blur-md p-2 shadow-2xl shadow-slate-950/40 ring-1 ring-white/40"
              >
                <button
                  type="button"
                  onClick={() => setLocOpen(true)}
                  className="flex items-center gap-2 rounded-xl bg-teal-50/80 border border-teal-100 px-3.5 py-2.5 text-xs font-semibold text-teal-900 hover:bg-teal-100/80 transition-colors sm:max-w-[200px] shrink-0"
                >
                  <LocateFixed className="h-4 w-4 text-teal-600 shrink-0" />
                  <span className="truncate">{location.label}</span>
                </button>
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search Dolo 650, Paracetamol, Antibiotics..."
                    className="w-full rounded-xl bg-transparent py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-teal-600/30 hover:brightness-110 active:scale-95 transition-all"
                >
                  Search <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium text-slate-200">
                <span className="glass-dark inline-flex items-center gap-1.5 rounded-full px-3 py-1">
                  <Clock className="h-3.5 w-3.5 text-emerald-300" /> {radiusLimit} KM Eligibility + Road ETA
                </span>
                <span className="glass-dark inline-flex items-center gap-1.5 rounded-full px-3 py-1">
                  <FileText className="h-3.5 w-3.5 text-sky-300" /> Pharmacist Rx Check
                </span>
                <span className="glass-dark inline-flex items-center gap-1.5 rounded-full px-3 py-1">
                  <Truck className="h-3.5 w-3.5 text-teal-300" /> Free delivery ₹499+
                </span>
              </div>
            </div>

            {/* Right Interactive 3D Stage */}
            <div className="lg:col-span-5 relative flex items-center justify-center">
              <div className="relative w-full h-[300px] sm:h-[360px] lg:h-[430px]">
                <div className="pointer-events-none absolute inset-6 rounded-full bg-gradient-to-tr from-teal-500/20 via-emerald-400/10 to-sky-400/20 blur-2xl" />
                <HeroMedScene className="w-full h-full pointer-events-none" />

                {/* Floating live API HUD badges */}
                <div className="glass-dark animate-float-slow absolute top-3 left-1 sm:left-3 rounded-2xl px-3.5 py-2.5 shadow-xl shadow-slate-950/30">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300">
                      <Store className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-extrabold leading-none text-white">
                        {loading ? '—' : pharmacies.length}
                      </p>
                      <p className="mt-0.5 text-[10px] font-medium text-teal-100/80">Online Pharmacies</p>
                    </div>
                  </div>
                </div>

                <div
                  className="glass-dark animate-float-slow absolute bottom-5 right-1 sm:right-2 rounded-2xl px-3.5 py-2.5 shadow-xl shadow-slate-950/30"
                  style={{ animationDelay: '1.6s' }}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-400/20 text-sky-300">
                      <Activity className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-extrabold leading-none text-white">
                        {loading ? '—' : medicines.length}
                      </p>
                      <p className="mt-0.5 text-[10px] font-medium text-sky-100/80">Live In-Stock SKUs</p>
                    </div>
                  </div>
                </div>

                <div
                  className="glass-dark animate-float-slow hidden sm:flex absolute bottom-12 left-4 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-teal-100 shadow-lg"
                  style={{ animationDelay: '0.8s' }}
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Synced Live • Max {radiusLimit} KM
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        {feedback && (
          <div className={`rounded-2xl border px-4 py-3.5 text-sm font-medium shadow-xs ${feedback.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
            {feedback.text}
          </div>
        )}
        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 shadow-xs">
            <strong>Unable to reach MediPOS backend:</strong> {error}.
          </div>
        )}

        {categories.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold text-slate-900">Browse by Category</h2>
              <Link to="/medicines" className="text-xs font-semibold text-teal-700 hover:text-teal-800 inline-flex items-center gap-1">
                All Filters <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {categories.map((cat) => (
                <Link
                  key={cat}
                  to={`/medicines?category=${encodeURIComponent(cat)}`}
                  className="card-elevate inline-flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-teal-400 hover:bg-gradient-to-r hover:from-teal-50 hover:to-emerald-50 hover:text-teal-800"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                  {cat}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Nearby Verified Pharmacies */}
        <section>
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">Nearby Verified Pharmacies</h2>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                Active, online MediPOS pharmacies within {radiusLimit} km straight-line radius
              </p>
            </div>
            <Link to="/pharmacies" className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100 transition-colors">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-44 rounded-3xl bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : pharmacies.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No online verified pharmacies found within {radiusLimit} km of your selected location.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {pharmacies.map((p) => (
                <Link
                  key={p.id}
                  to={`/pharmacies/${p.id}`}
                  className="group card-elevate rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs hover:border-teal-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Online
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700">
                        <ShieldCheck className="h-3.5 w-3.5" /> Verified
                      </span>
                    </div>
                    <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50 border border-teal-100 text-teal-700 group-hover:from-teal-600 group-hover:to-emerald-500 group-hover:text-white transition-all">
                        <Store className="h-4 w-4" />
                      </span>
                      <span className="truncate">{p.name}</span>
                    </h3>
                    <p className="mt-2.5 text-xs text-slate-500 flex items-start gap-1.5 leading-relaxed">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>{p.address}{p.city ? `, ${p.city}` : ''}</span>
                    </p>
                  </div>
                  <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Phone className="h-3.5 w-3.5" /> {p.phone}
                    </span>
                    {p.roadDistanceKm != null ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 font-bold text-teal-800">
                        {p.roadDistanceKm} km • ~{p.estimatedDeliveryMinutes}m
                      </span>
                    ) : (
                      <span className="text-slate-400 font-medium">{p.openingHours}</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Available Right Now */}
        <section>
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">Available Right Now</h2>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                Live non-expired inventory sorted smartly by availability, distance &amp; ETA
              </p>
            </div>
            <Link to="/medicines" className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100 transition-colors">
              Full Catalogue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-72 rounded-3xl bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : medicines.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No in-stock medicines returned within {radiusLimit} km.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {medicines.map((m) => (
                <MedicineCard key={`${m.pharmacyId}-${m.id}`} med={m} onAdd={handleAdd} adding={addingId === m.id} />
              ))}
            </div>
          )}
        </section>

        {/* Prescription Upload CTA */}
        <section className="hero-mesh relative overflow-hidden rounded-3xl p-7 sm:p-10 text-white shadow-xl shadow-slate-900/15">
          <div className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-40" />
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-teal-400/25 blur-3xl" />
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-xl space-y-2.5">
              <span className="glass-dark inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-emerald-200">
                <FileText className="h-3.5 w-3.5" /> Schedule H &amp; Rx Orders
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
                Have a doctor&apos;s prescription?
              </h2>
              <p className="text-sm text-slate-200/90 leading-relaxed">
                Upload your prescription securely and let a licensed pharmacist at your selected MediPOS store verify it before dispatch.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/prescriptions"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-400 to-emerald-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-teal-500/30 hover:brightness-110 active:scale-95 transition-all"
              >
                <UploadCloud className="h-4 w-4" />
                Upload Prescription
              </Link>
              <Link
                to="/track"
                className="glass-dark inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
              >
                Track Order
              </Link>
            </div>
          </div>
        </section>
      </div>
      <LocationModal open={locOpen} onClose={() => setLocOpen(false)} />
    </div>
  );
}

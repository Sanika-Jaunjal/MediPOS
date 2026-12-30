import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  FileText,
  LocateFixed,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import LocationModal from '../components/LocationModal';
import MedicineCard from '../components/MedicineCard';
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
        radiusKm: location.radiusKm || 25,
        size: 6,
      }),
      quickmedApi.searchMedicines({
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
        inStockOnly: true,
        size: 8,
      }),
      quickmedApi.getCategories().catch(() => ({ data: [] })),
    ])
      .then(([pRes, mRes, cRes]) => {
        if (!active) return;
        setPharmacies(pRes?.data?.content || []);
        setMedicines(mRes?.data?.content || []);
        setCategories(cRes?.data || []);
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
  }, [location.lat, location.lng, location.city, location.radiusKm]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/medicines?query=${encodeURIComponent(query.trim())}` : '/medicines');
  };

  const handleAdd = async (med) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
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

  return (
    <div className="space-y-10 pb-10">
      {/* Hero */}
      <section className="bg-gradient-to-br from-[#0b1739] via-[#0f3b4a] to-[#0f766e] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Local Pharmacies • Live MediPOS Stock
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Medicines delivered from trusted pharmacies near you.
            </h1>
            <p className="text-sm sm:text-base text-slate-200">
              Real-time pricing, non-expired batch availability, and pharmacist-verified prescription ordering — directly synced with MediPOS stores.
            </p>

            {/* Location + Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-6 flex flex-col sm:flex-row gap-2 rounded-2xl bg-white p-2 shadow-xl"
            >
              <button
                type="button"
                onClick={() => setLocOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:max-w-[190px] shrink-0"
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
                  className="w-full rounded-xl py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition-colors"
              >
                Search <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick Links */}
            <div className="flex flex-wrap gap-3 pt-2 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-emerald-300" /> Live Stock Sync</span>
              <span className="inline-flex items-center gap-1.5"><FileText className="h-3.5 w-3.5 text-emerald-300" /> Pharmacist Rx Check</span>
              <span className="inline-flex items-center gap-1.5"><Truck className="h-3.5 w-3.5 text-emerald-300" /> Free delivery ₹499+</span>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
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
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <strong>Unable to reach MediPOS backend:</strong> {error}. Make sure the Spring Boot API is running at <code>localhost:8080</code>.
          </div>
        )}

        {/* Categories */}
        {categories.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-slate-900">Browse by Category</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat}
                  to={`/medicines?category=${encodeURIComponent(cat)}`}
                  className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-400 hover:bg-teal-50 hover:text-teal-800 transition-colors"
                >
                  {cat}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Nearby Pharmacies */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Connected MediPOS Pharmacies</h2>
              <p className="text-xs text-slate-500">Verified, active stores currently accepting online orders</p>
            </div>
            <Link to="/pharmacies" className="text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-36 rounded-2xl bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : pharmacies.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No online verified pharmacies found for this location.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pharmacies.map((p) => (
                <Link
                  key={p.id}
                  to={`/pharmacies/${p.id}`}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-teal-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700">
                        <ShieldCheck className="h-3.5 w-3.5" /> Verified
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Store className="h-4 w-4 text-teal-600 shrink-0" />
                      <span className="truncate">{p.name}</span>
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-500 flex items-start gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>{p.address}{p.city ? `, ${p.city}` : ''}</span>
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {p.phone}</span>
                    {p.distanceKm != null ? (
                      <span className="font-semibold text-teal-700">{p.distanceKm} km away</span>
                    ) : (
                      <span className="text-slate-400">{p.openingHours}</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Live Medicines */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Available Right Now</h2>
              <p className="text-xs text-slate-500">Live non-expired inventory pulled directly from pharmacy batches</p>
            </div>
            <Link to="/medicines" className="text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1">
              Full Catalogue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-56 rounded-2xl bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : medicines.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No in-stock medicines returned from connected pharmacies.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {medicines.map((m) => (
                <MedicineCard key={`${m.pharmacyId}-${m.id}`} med={m} onAdd={handleAdd} adding={addingId === m.id} />
              ))}
            </div>
          )}
        </section>

        {/* Rx CTA */}
        <section className="rounded-3xl bg-gradient-to-r from-teal-700 to-emerald-600 p-6 sm:p-8 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-xl font-extrabold flex items-center gap-2">
              <FileText className="h-5 w-5" /> Have a doctor&apos;s prescription?
            </h3>
            <p className="text-sm text-emerald-100">
              Upload your Rx image or PDF securely for Schedule H / H1 medicines. A licensed MediPOS pharmacist reviews it directly.
            </p>
          </div>
          <Link
            to="/prescriptions"
            className="shrink-0 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-teal-800 hover:bg-emerald-50 transition-colors"
          >
            Upload Prescription
          </Link>
        </section>
      </div>

      <LocationModal open={locOpen} onClose={() => setLocOpen(false)} />
    </div>
  );
}

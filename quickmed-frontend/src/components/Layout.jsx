import { useState } from 'react';
import {
  FileText,
  LocateFixed,
  LogOut,
  MapPin,
  Menu,
  Package,
  Pill,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  User,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLocationContext } from '../context/LocationContext';
import LocationModal from './LocationModal';

export default function Layout() {
  const { customer, isAuthenticated, logout } = useAuth();
  const { cart } = useCart();
  const { location } = useLocationContext();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [locModalOpen, setLocModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/medicines?query=${encodeURIComponent(q)}` : '/medicines');
    setMenuOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all ${
      isActive
        ? 'bg-gradient-to-r from-teal-600 to-emerald-500 text-white shadow-sm shadow-teal-600/25'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 glass-light border-b border-slate-200/80 shadow-[0_4px_24px_-12px_rgba(15,23,42,0.12)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link to="/" className="group flex items-center gap-2.5 shrink-0">
                <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 via-teal-600 to-cyan-500 text-white shadow-md shadow-teal-600/25 group-hover:scale-105 transition-transform">
                  <Pill className="h-5 w-5 -rotate-45" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-300 ring-2 ring-white" />
                </div>
                <div className="leading-tight">
                  <span className="font-display text-base font-extrabold tracking-tight text-slate-900">
                    Quick<span className="bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">Med</span>
                  </span>
                  <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
                    by MediPOS
                  </span>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => setLocModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-teal-200/80 bg-teal-50/70 px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100/80 hover:border-teal-300 transition-all max-w-[205px]"
              >
                <MapPin className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                <span className="truncate">{location.label}</span>
              </button>
            </div>

            <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-sm lg:max-w-md mx-2">
              <div className="relative w-full group">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-teal-600 transition-colors" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search medicines, salts..."
                  className="w-full rounded-full border border-slate-200/90 bg-slate-50/90 py-2 pl-10 pr-4 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/10 transition-all"
                />
              </div>
            </form>

            <div className="flex items-center gap-2">
              <nav className="hidden lg:flex items-center gap-1 mr-1">
                <NavLink to="/pharmacies" className={navLinkClass}><Store className="h-3.5 w-3.5" /> Pharmacies</NavLink>
                <NavLink to="/medicines" className={navLinkClass}><Pill className="h-3.5 w-3.5" /> Medicines</NavLink>
                <NavLink to="/prescriptions" className={navLinkClass}><FileText className="h-3.5 w-3.5" /> Rx Upload</NavLink>
                <NavLink to="/orders" className={navLinkClass}><Package className="h-3.5 w-3.5" /> Orders</NavLink>
              </nav>

              <Link
                to="/cart"
                className="relative inline-flex items-center justify-center rounded-full border border-slate-200 bg-white p-2.5 text-slate-700 hover:border-teal-300 hover:text-teal-700 hover:shadow-sm transition-all"
                aria-label="Shopping cart"
              >
                <ShoppingCart className="h-4 w-4" />
                {cart.totalItems > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-teal-600 to-emerald-500 px-1 text-[10px] font-bold text-white shadow-md">
                    {cart.totalItems}
                  </span>
                )}
              </Link>

              {isAuthenticated ? (
                <div className="hidden sm:flex items-center gap-1.5 pl-1">
                  <Link
                    to="/profile"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50/40 transition-all"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-[10px] font-bold text-white">
                      {(customer?.fullName || 'U').charAt(0).toUpperCase()}
                    </span>
                    <span className="max-w-[90px] truncate">{customer?.fullName?.split(' ')[0] || 'Account'}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => { logout(); navigate('/'); }}
                    className="rounded-full p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                    title="Sign out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-slate-900 to-teal-900 px-4 py-2 text-xs font-bold text-white hover:shadow-lg hover:shadow-teal-900/20 hover:-translate-y-0.5 transition-all"
                >
                  Sign In
                </Link>
              )}

              <button
                type="button"
                onClick={() => setMenuOpen(!menuOpen)}
                className="inline-flex lg:hidden rounded-full border border-slate-200 bg-white p-2 text-slate-700"
                aria-label="Toggle menu"
              >
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <div className="lg:hidden border-t border-slate-200/80 bg-white/95 backdrop-blur-md px-4 py-4 space-y-3 animate-fade-up">
            <button
              type="button"
              onClick={() => { setLocModalOpen(true); setMenuOpen(false); }}
              className="flex w-full items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-2.5 text-xs font-semibold text-teal-900"
            >
              <LocateFixed className="h-4 w-4 text-teal-600" />
              <span className="truncate">{location.label}</span>
            </button>
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search medicines..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm"
              />
            </form>
            <div className="grid grid-cols-2 gap-2">
              <Link to="/pharmacies" onClick={() => setMenuOpen(false)} className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 flex items-center gap-2"><Store className="h-4 w-4 text-teal-600" /> Pharmacies</Link>
              <Link to="/medicines" onClick={() => setMenuOpen(false)} className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 flex items-center gap-2"><Pill className="h-4 w-4 text-teal-600" /> Medicines</Link>
              <Link to="/prescriptions" onClick={() => setMenuOpen(false)} className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 flex items-center gap-2"><FileText className="h-4 w-4 text-teal-600" /> Rx Upload</Link>
              <Link to="/orders" onClick={() => setMenuOpen(false)} className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 flex items-center gap-2"><Package className="h-4 w-4 text-teal-600" /> Orders</Link>
              <Link to="/track" onClick={() => setMenuOpen(false)} className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 flex items-center gap-2"><MapPin className="h-4 w-4 text-teal-600" /> Track</Link>
              <Link to={isAuthenticated ? '/profile' : '/login'} onClick={() => setMenuOpen(false)} className="rounded-xl bg-gradient-to-r from-teal-600 to-emerald-500 px-3 py-2.5 text-xs font-bold text-white flex items-center gap-2 justify-center"><User className="h-4 w-4" /> {isAuthenticated ? 'Profile' : 'Sign In'}</Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="hero-mesh text-slate-300 mt-16 border-t border-teal-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 text-slate-950 shadow-lg">
              <Pill className="h-5 w-5 -rotate-45" />
            </div>
            <div>
              <p className="font-display text-sm font-extrabold text-white">MediPOS QuickMed</p>
              <p className="text-xs text-slate-300/80 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Live 6 km hyperlocal inventory synced with verified pharmacies
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-slate-200">
            <Link to="/track" className="hover:text-emerald-300 transition-colors">Track Order</Link>
            <Link to="/pharmacies" className="hover:text-emerald-300 transition-colors">Find Pharmacies</Link>
            <Link to="/medicines" className="hover:text-emerald-300 transition-colors">Catalogue</Link>
            <Link to="/prescriptions" className="hover:text-emerald-300 transition-colors">Upload Rx</Link>
          </div>
        </div>
      </footer>

      <LocationModal open={locModalOpen} onClose={() => setLocModalOpen(false)} />
    </div>
  );
}

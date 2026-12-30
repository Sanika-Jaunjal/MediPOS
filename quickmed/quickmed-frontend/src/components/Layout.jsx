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
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-teal-50 text-teal-800'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* Brand + Location */}
            <div className="flex items-center gap-3 min-w-0">
              <Link to="/" className="flex items-center gap-2 shrink-0">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 text-white shadow-sm">
                  <Pill className="h-5 w-5" />
                </div>
                <div className="leading-tight">
                  <span className="text-base font-extrabold tracking-tight text-slate-900">
                    Quick<span className="text-teal-600">Med</span>
                  </span>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    by MediPOS
                  </span>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => setLocModalOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50/50 transition-colors max-w-[200px]"
              >
                <MapPin className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                <span className="truncate">{location.label}</span>
              </button>
            </div>

            {/* Search (Desktop) */}
            <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-md mx-4">
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search medicines, salts, categories..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>
            </form>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              <nav className="hidden lg:flex items-center gap-1 mr-1">
                <NavLink to="/pharmacies" className={navLinkClass}>
                  <Store className="h-4 w-4" /> Pharmacies
                </NavLink>
                <NavLink to="/medicines" className={navLinkClass}>
                  <Pill className="h-4 w-4" /> Medicines
                </NavLink>
                <NavLink to="/prescriptions" className={navLinkClass}>
                  <FileText className="h-4 w-4" /> Rx Upload
                </NavLink>
                <NavLink to="/orders" className={navLinkClass}>
                  <Package className="h-4 w-4" /> Orders
                </NavLink>
              </nav>

              <Link
                to="/cart"
                className="relative inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:border-teal-300 hover:text-teal-700 transition-colors"
                aria-label="Shopping cart"
              >
                <ShoppingCart className="h-5 w-5" />
                {cart.totalItems > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-600 px-1 text-[11px] font-bold text-white shadow-sm">
                    {cart.totalItems}
                  </span>
                )}
              </Link>

              {isAuthenticated ? (
                <div className="hidden sm:flex items-center gap-1.5 pl-1">
                  <Link
                    to="/profile"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 transition-colors"
                  >
                    <User className="h-4 w-4 text-teal-700" />
                    <span className="max-w-[100px] truncate">
                      {customer?.fullName?.split(' ')[0] || 'Account'}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      navigate('/');
                    }}
                    className="rounded-xl p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                    title="Sign out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 transition-colors shadow-sm"
                >
                  Sign In
                </Link>
              )}

              <button
                type="button"
                onClick={() => setMenuOpen(!menuOpen)}
                className="inline-flex lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700"
                aria-label="Toggle menu"
              >
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <button
              type="button"
              onClick={() => {
                setLocModalOpen(true);
                setMenuOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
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
              <Link to="/pharmacies" onClick={() => setMenuOpen(false)} className="rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 flex items-center gap-2">
                <Store className="h-4 w-4 text-teal-600" /> Pharmacies
              </Link>
              <Link to="/medicines" onClick={() => setMenuOpen(false)} className="rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 flex items-center gap-2">
                <Pill className="h-4 w-4 text-teal-600" /> Medicines
              </Link>
              <Link to="/prescriptions" onClick={() => setMenuOpen(false)} className="rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 flex items-center gap-2">
                <FileText className="h-4 w-4 text-teal-600" /> Rx Upload
              </Link>
              <Link to="/orders" onClick={() => setMenuOpen(false)} className="rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 flex items-center gap-2">
                <Package className="h-4 w-4 text-teal-600" /> Orders
              </Link>
              <Link to="/track" onClick={() => setMenuOpen(false)} className="rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-teal-600" /> Track Order
              </Link>
              <Link to={isAuthenticated ? '/profile' : '/login'} onClick={() => setMenuOpen(false)} className="rounded-xl bg-teal-600 px-3 py-2.5 text-sm font-semibold text-white flex items-center gap-2 justify-center">
                <User className="h-4 w-4" /> {isAuthenticated ? 'Profile' : 'Sign In'}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Pill className="h-4 w-4 text-teal-600" />
            <span className="font-semibold text-slate-700">MediPOS QuickMed</span>
            <span>— Live inventory powered by connected verified MediPOS pharmacies.</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/track" className="hover:text-teal-700">Track Order</Link>
            <Link to="/pharmacies" className="hover:text-teal-700">Find Pharmacies</Link>
            <Link to="/prescriptions" className="hover:text-teal-700">Upload Rx</Link>
          </div>
        </div>
      </footer>

      <LocationModal open={locModalOpen} onClose={() => setLocModalOpen(false)} />
    </div>
  );
}

import { Bell, LogOut, Menu, PlusCircle, RotateCcw, Search, Sparkles } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { usePharmacy } from '../../context/PharmacyContext';

const PAGE_TITLES = {
  '/': { title: 'Executive Dashboard', subtitle: 'Real-time pharmacy revenue, stock health & AI summary' },
  '/medicines': { title: 'Medicine Management', subtitle: 'Master drug catalog, pricing, GST & schedule compliance' },
  '/smart-receiving': { title: 'Smart Stock Receiving', subtitle: 'Camera, webcam, barcode & AI OCR strip/invoice scanner' },
  '/inventory': { title: 'Inventory Management', subtitle: 'Batch-wise stock ledger, expiry tracking & adjustments' },
  '/billing': { title: 'Sales & Billing POS', subtitle: 'Fast GST invoicing, cart checkout & receipt printing' },
  '/quickmed-orders': { title: 'QuickMed Online Orders', subtitle: 'Verify prescriptions, accept orders & sync live inventory' },
  '/suppliers': { title: 'Supplier Management', subtitle: 'Authorized distributors, GSTINs & purchase orders' },
  '/ai-insights': { title: 'AI Alerts & Insights', subtitle: 'Demand forecasting, expiry risk & smart reorder engine' },
};

export default function Navbar({ onOpenMobileMenu, onOpenMorningAlert }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { alertsSummary, globalSearch, setGlobalSearch, resetAllData } = usePharmacy();
  const { user, logout, canAccess } = useAuth();
  const { notify } = useNotification();

  const meta = PAGE_TITLES[location.pathname] || PAGE_TITLES['/'];

  const handleReset = () => {
    resetAllData();
    notify({
      title: 'Demo Data Restored',
      message: 'All medicines, invoices, suppliers, and logs have been reset to default sample data.',
      type: 'info',
    });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 backdrop-blur-md px-4 lg:px-6 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-[#0b1739] truncate">{meta.title}</h1>
          <p className="hidden sm:block text-xs text-slate-500 truncate">{meta.subtitle}</p>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <div className="relative hidden md:block w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Quick search medicine or batch..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        {canAccess('/billing') && (
          <button
            type="button"
            onClick={() => navigate('/billing')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1739] px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1a326d] transition-colors"
          >
            <PlusCircle className="h-4 w-4 text-cyan-300" />
            <span className="hidden sm:inline">New Bill</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => (onOpenMorningAlert ? onOpenMorningAlert() : navigate('/ai-insights'))}
          className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-[#0b1739] transition-colors"
          title="Daily Emergency, Expiry & Low Stock Briefing"
        >
          <Bell className="h-4 w-4" />
          {alertsSummary.totalAlerts > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
              {alertsSummary.totalAlerts}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-[#0b1739] transition-colors"
          title="Reset sample pharmacy data"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Reset Demo</span>
        </button>

        <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#0b1739] to-blue-600 text-xs font-bold text-white">
            {user?.initials || 'DA'}
          </div>
          <div className="hidden xl:block leading-tight">
            <p className="text-xs font-semibold text-[#0b1739] flex items-center gap-1">
              {user?.name || 'Dr. Arjun'} <Sparkles className="h-3 w-3 text-blue-600" />
            </p>
            <p className="text-[11px] text-slate-500">{user?.shortRole || 'Admin'}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors"
            title="Sign out & switch role"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}

import {
  Activity,
  Boxes,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Pill,
  ReceiptIndianRupee,
  ScanLine,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usePharmacy } from '../../context/PharmacyContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/medicines', label: 'Medicine Management', icon: Pill },
  { to: '/smart-receiving', label: 'Smart Stock Receiving', icon: ScanLine, tag: 'OCR' },
  { to: '/inventory', label: 'Inventory Management', icon: Boxes },
  { to: '/billing', label: 'Sales & Billing', icon: ReceiptIndianRupee },
  { to: '/quickmed-orders', label: 'QuickMed Orders', icon: ShoppingBag, tag: 'LIVE' },
  { to: '/suppliers', label: 'Supplier Management', icon: Truck },
  { to: '/ai-insights', label: 'AI Alerts & Insights', icon: BrainCircuit, showAlerts: true },
];

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { alertsSummary, backendStatus, checkBackendConnection } = usePharmacy();
  const { user, canAccess } = useAuth();
  const visibleNavItems = NAV_ITEMS.filter((item) => canAccess(item.to));

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#060e24]/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-gradient-to-b from-[#0b1739] via-[#091330] to-[#060e24] text-white transition-all duration-300 lg:static lg:translate-x-0 ${
          collapsed ? 'lg:w-20' : 'lg:w-68'
        } ${mobileOpen ? 'translate-x-0 w-72' : '-translate-x-full'}`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-white/10">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 shadow-lg shadow-blue-500/25">
              <Activity className="h-5 w-5 text-white" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-lg font-extrabold tracking-tight text-white">
                    MediPOS
                  </span>
                  <span className="rounded-md bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300 border border-cyan-400/30">
                    AI
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">Smart Pharmacy Suite</p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {!collapsed && (
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Core Modules
            </p>
          )}
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  } ${collapsed ? 'justify-center' : ''}`
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                {!collapsed && item.tag && (
                  <span className="rounded-md bg-cyan-400/15 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300 border border-cyan-400/25">
                    {item.tag}
                  </span>
                )}
                {!collapsed && item.showAlerts && alertsSummary.totalAlerts > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">
                    {alertsSummary.totalAlerts}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Status Card */}
        <div className="p-3 border-t border-white/10">
          {!collapsed ? (
            <div className="rounded-xl bg-white/5 border border-white/10 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white truncate">
                  {user?.shortRole || 'Store #IND-BLR-01'}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Active
                </span>
              </div>
              <button
                type="button"
                onClick={checkBackendConnection}
                className="mt-1.5 flex w-full items-center justify-between text-[11px] text-slate-400 hover:text-white transition-colors"
                title="Click to test Spring Boot + MySQL connection"
              >
                <span>
                  {backendStatus === 'connected'
                    ? 'Spring Boot + MySQL'
                    : backendStatus === 'checking'
                    ? 'Connecting API...'
                    : 'LocalStorage Fallback'}
                </span>
                <span
                  className={`font-semibold ${
                    backendStatus === 'connected'
                      ? 'text-emerald-400'
                      : backendStatus === 'checking'
                      ? 'text-amber-300'
                      : 'text-slate-400'
                  }`}
                >
                  {backendStatus === 'connected'
                    ? '● Live'
                    : backendStatus === 'checking'
                    ? '● ...'
                    : '↻ Retry'}
                </span>
              </button>
            </div>
          ) : (
            <div className="flex justify-center" title="Synced • LocalStorage Active">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  BrainCircuit,
  IndianRupee,
  Pill,
  PlusCircle,
  ReceiptIndianRupee,
  ScanLine,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Badge from '../components/common/Badge';
import StatCard from '../components/common/StatCard';
import { usePharmacy } from '../context/PharmacyContext';
import { WEEKLY_SALES_SERIES } from '../data/seedData';
import { formatDate, formatINR, getDaysUntilExpiry, getStockStatus } from '../utils/formatters';

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    medicines,
    invoices,
    alertsSummary,
    dashboardSummary,
    backendStatus,
    refreshAnalytics,
  } = usePharmacy();

  useEffect(() => {
    if (backendStatus === 'connected') {
      refreshAnalytics();
    }
  }, [backendStatus, refreshAnalytics]);

  const metrics = useMemo(() => {
    if (dashboardSummary) {
      return {
        totalSales: Number(dashboardSummary.totalRevenue || 0),
        invoiceCount: dashboardSummary.invoiceCount ?? invoices.length,
        medicineCount: dashboardSummary.medicineCount ?? medicines.length,
        totalUnits: dashboardSummary.totalUnits ?? 0,
        inventoryValue: Number(dashboardSummary.inventoryValue || 0),
        totalAlerts: dashboardSummary.totalAlerts ?? alertsSummary.totalAlerts,
        lowStockCount: dashboardSummary.lowStockCount ?? alertsSummary.lowStock.length,
        expiringSoonCount: dashboardSummary.expiringSoonCount ?? alertsSummary.expiringSoon.length,
        expiredCount: dashboardSummary.expiredCount ?? alertsSummary.expired.length,
      };
    }
    const totalSales = invoices.reduce((acc, inv) => acc + (inv.netPayable || 0), 0);
    const totalUnits = medicines.reduce((acc, m) => acc + (m.stock || 0), 0);
    const inventoryValue = medicines.reduce((acc, m) => acc + m.stock * m.purchasePrice, 0);
    return {
      totalSales,
      invoiceCount: invoices.length,
      medicineCount: medicines.length,
      totalUnits,
      inventoryValue,
      totalAlerts: alertsSummary.totalAlerts,
      lowStockCount: alertsSummary.lowStock.length,
      expiringSoonCount: alertsSummary.expiringSoon.length,
      expiredCount: alertsSummary.expired.length,
    };
  }, [dashboardSummary, medicines, invoices, alertsSummary]);

  const weeklySeries = dashboardSummary?.weeklySalesSeries || WEEKLY_SALES_SERIES;

  const categoryData = useMemo(() => {
    if (dashboardSummary?.categoryStock?.length > 0) {
      return dashboardSummary.categoryStock;
    }
    const map = {};
    medicines.forEach((m) => {
      map[m.category] = (map[m.category] || 0) + m.stock;
    });
    return Object.entries(map)
      .map(([name, units]) => ({ name: name.split(' ')[0], fullName: name, units }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 6);
  }, [dashboardSummary, medicines]);

  const urgentItems = useMemo(() => {
    if (dashboardSummary?.urgentWatchlist) {
      return dashboardSummary.urgentWatchlist;
    }
    return medicines
      .filter((m) => getDaysUntilExpiry(m.expiryDate) <= 30 || m.stock <= m.reorderLevel)
      .slice(0, 5);
  }, [dashboardSummary, medicines]);

  const recentInvoicesList = dashboardSummary?.recentInvoices || invoices.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Hero Banner / Quick Launchpad */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b1739] via-[#132963] to-[#1d4ed8] p-6 text-white shadow-lg">
        <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cyan-200 border border-white/15 mb-2">
              <BrainCircuit className="h-3.5 w-3.5" />
              MediPOS AI Engine Active
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              Good Morning, Dr. Arjun
            </h2>
            <p className="mt-1 text-sm text-blue-100 max-w-xl">
              You have{' '}
              <span className="font-bold text-white">{metrics.totalAlerts} active alerts</span>{' '}
              ({metrics.lowStockCount} low stock, {metrics.expiringSoonCount}{' '}
              expiring soon, {metrics.expiredCount} expired). Inventory valuation stands at{' '}
              <span className="font-bold text-cyan-300">{formatINR(metrics.inventoryValue)}</span>.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/billing')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#0b1739] shadow-md hover:bg-blue-50 transition-colors"
            >
              <ReceiptIndianRupee className="h-4 w-4 text-blue-600" />
              Open POS Billing
            </button>
            <button
              type="button"
              onClick={() => navigate('/smart-receiving')}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white border border-white/20 hover:bg-white/25 transition-colors"
            >
              <ScanLine className="h-4 w-4 text-cyan-300" />
              Smart OCR Receive
            </button>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-cyan-400/15 blur-2xl" />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Revenue"
          value={formatINR(metrics.totalSales)}
          subtitle={`Across ${metrics.invoiceCount} GST invoices`}
          icon={IndianRupee}
          trend={backendStatus === 'connected' ? 'MySQL Live' : 'Demo'}
          trendUp
          accent="navy"
          onClick={() => navigate('/billing')}
        />
        <StatCard
          title="Medicine Catalog"
          value={`${metrics.medicineCount} SKUs`}
          subtitle={`${metrics.totalUnits} total strips/units in stock`}
          icon={Pill}
          trend="Active"
          trendUp
          accent="blue"
          onClick={() => navigate('/medicines')}
        />
        <StatCard
          title="Stock Valuation"
          value={formatINR(metrics.inventoryValue)}
          subtitle="At purchase cost (excl. margin)"
          icon={Boxes}
          trend={backendStatus === 'connected' ? 'Synced' : 'Local'}
          trendUp
          accent="emerald"
          onClick={() => navigate('/inventory')}
        />
        <StatCard
          title="Critical Alerts"
          value={metrics.totalAlerts}
          subtitle={`${metrics.expiringSoonCount} expiring • ${metrics.lowStockCount} low stock`}
          icon={AlertTriangle}
          trend={metrics.totalAlerts > 0 ? 'Action Needed' : 'Healthy'}
          trendUp={metrics.totalAlerts === 0}
          accent="rose"
          onClick={() => navigate('/ai-insights')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Revenue & Profit Trend */}
        <div className="lg:col-span-2 rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0b1739] flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-600" />
                7-Day Revenue & Gross Profit
              </h3>
              <p className="text-xs text-slate-500">Daily POS sales performance (INR)</p>
            </div>
            <Badge variant={dashboardSummary ? 'success' : 'info'}>
              {dashboardSummary ? 'MySQL Live' : 'Demo Series'}
            </Badge>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklySeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v / 1000}k`}
                />
                <Tooltip
                  formatter={(value) => formatINR(value)}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 25px -5px rgba(11,23,57,0.1)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#1d4ed8"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="profit"
                  name="Gross Profit"
                  stroke="#0891b2"
                  strokeWidth={2}
                  fill="url(#profGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Stock BarChart */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#0b1739]">Stock by Category</h3>
            <p className="text-xs text-slate-500">Units available per therapeutic class</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ top: 0, right: 16, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={80}
                  tick={{ fontSize: 11, fill: '#0b1739', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val) => [`${val} units`, 'Stock']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Bar dataKey="units" fill="#0b1739" radius={[0, 8, 8, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Urgent Watchlist + Recent Invoices */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Urgent Watchlist */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0b1739]">Expiry & Reorder Watchlist</h3>
              <p className="text-xs text-slate-500">Items requiring immediate pharmacist attention</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/inventory')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              View Ledger <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {urgentItems.map((med) => {
              const status = getStockStatus(med);
              return (
                <div key={med.id} className="flex items-center justify-between py-3 gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0b1739] truncate">{med.name}</p>
                    <p className="text-xs text-slate-500">
                      Batch {med.batchNumber} • Exp: {formatDate(med.expiryDate)} • Stock: {med.stock}
                    </p>
                  </div>
                  <Badge variant={status.variant} dot>
                    {status.label}
                  </Badge>
                </div>
              );
            })}
            {urgentItems.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-500">All stock & expiry levels look healthy!</p>
            )}
          </div>
        </div>

        {/* Recent POS Invoices */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0b1739]">Recent POS Invoices</h3>
              <p className="text-xs text-slate-500">Latest GST bills generated at counter</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/billing')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              <PlusCircle className="h-3.5 w-3.5" /> Create Bill
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="pb-2.5 font-semibold">Invoice</th>
                  <th className="pb-2.5 font-semibold">Patient</th>
                  <th className="pb-2.5 font-semibold">Mode</th>
                  <th className="pb-2.5 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentInvoicesList.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 font-semibold text-[#0b1739]">{inv.invoiceNumber}</td>
                    <td className="py-2.5 text-slate-600">{inv.customerName}</td>
                    <td className="py-2.5">
                      <Badge variant="navy">{inv.paymentMode}</Badge>
                    </td>
                    <td className="py-2.5 text-right font-bold text-[#0b1739]">
                      {formatINR(inv.netPayable)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

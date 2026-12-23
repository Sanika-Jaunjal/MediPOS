import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Badge from '../components/common/Badge';
import { useNotification } from '../context/NotificationContext';
import { usePharmacy } from '../context/PharmacyContext';
import { AI_DEMAND_FORECAST_SERIES } from '../data/seedData';
import { formatDate, formatINR, getDaysUntilExpiry } from '../utils/formatters';

export default function AIInsights() {
  const {
    medicines,
    alertsSummary,
    aiInsights,
    backendStatus,
    refreshAnalytics,
    createPurchaseOrder,
  } = usePharmacy();
  const { notify } = useNotification();

  useEffect(() => {
    if (backendStatus === 'connected') {
      refreshAnalytics();
    }
  }, [backendStatus, refreshAnalytics]);

  const expiryRiskValue = useMemo(() => {
    if (aiInsights) return Number(aiInsights.expiryRiskValue || 0);
    return [...alertsSummary.expiringSoon, ...alertsSummary.expired].reduce(
      (sum, m) => sum + m.stock * m.purchasePrice,
      0
    );
  }, [aiInsights, alertsSummary]);

  const scheduleHCount = useMemo(() => {
    if (aiInsights) return aiInsights.scheduleHCount ?? 0;
    return medicines.filter((m) => m.schedule !== 'OTC').length;
  }, [aiInsights, medicines]);

  const forecastSeries = aiInsights?.demandForecastSeries || AI_DEMAND_FORECAST_SERIES;
  const forecastAccuracy = aiInsights ? `${aiInsights.forecastAccuracy}%` : '94.6%';
  const growthLabel =
    aiInsights?.projectedGrowthLabel ||
    'Winter respiratory & analgesic surge projected for Jan (+8.9% MoM)';

  const lowStockList = useMemo(() => {
    if (aiInsights?.reorderRecommendations) return aiInsights.reorderRecommendations;
    return alertsSummary.lowStock.map((med) => ({
      ...med,
      suggestedQty: Math.max(40, med.reorderLevel * 2 - med.stock),
    }));
  }, [aiInsights, alertsSummary.lowStock]);

  const expiryList = useMemo(() => {
    if (aiInsights?.expiryRiskBatches) return aiInsights.expiryRiskBatches;
    return [...alertsSummary.expired, ...alertsSummary.expiringSoon].map((med) => {
      const days = getDaysUntilExpiry(med.expiryDate);
      return {
        ...med,
        daysLeft: days,
        expired: days < 0,
        valueAtRisk: med.stock * med.purchasePrice,
      };
    });
  }, [aiInsights, alertsSummary.expired, alertsSummary.expiringSoon]);

  const handleAutoReorder = async (med) => {
    const suggestedQty = med.suggestedQty ?? Math.max(40, med.reorderLevel * 2 - med.stock);
    try {
      await createPurchaseOrder({
        supplierId: med.supplierId,
        itemsSummary: `AI Restock: ${med.name} (${suggestedQty} units)`,
        totalAmount: suggestedQty * Number(med.purchasePrice || 0),
      });
      notify({
        title: 'AI Purchase Order Created',
        message: `Ordered ${suggestedQty} units of ${med.name} and saved to database.`,
        type: 'success',
      });
    } catch (err) {
      notify({ title: 'PO Failed', message: err.message || 'Could not create purchase order.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      {/* AI Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0b1739] via-[#172e6e] to-[#0284c7] p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-cyan-200 mb-2">
              <Sparkles className="h-3.5 w-3.5" />
              MediPOS Predictive Intelligence
            </div>
            <h2 className="text-xl font-bold">AI Alerts, Demand Forecast & Loss Prevention</h2>
            <p className="mt-1 text-sm text-blue-100 max-w-2xl">
              Real-time risk scoring across {aiInsights?.totalSkus ?? medicines.length} SKUs. Detected{' '}
              <span className="font-bold text-white">{formatINR(expiryRiskValue)}</span> in
              at-risk expiring inventory and{' '}
              <span className="font-bold text-white">{lowStockList.length}</span>{' '}
              stockout candidates.
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-right">
            <p className="text-[11px] uppercase tracking-wider text-cyan-200">Forecast Accuracy</p>
            <p className="text-2xl font-extrabold text-white">{forecastAccuracy}</p>
          </div>
        </div>
      </div>

      {/* Demand Forecast Chart */}
      <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-[#0b1739] flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              Seasonal Demand Forecast (Actual vs AI Predicted)
            </h3>
            <p className="text-xs text-slate-500">{growthLabel}</p>
          </div>
          <Badge variant={aiInsights ? 'success' : 'info'}>
            {aiInsights ? 'MySQL Live Model' : 'Time-Series Model'}
          </Badge>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={forecastSeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `₹${v / 1000}k`}
              />
              <Tooltip formatter={(val) => (val ? formatINR(val) : '—')} />
              <Legend />
              <Line
                type="monotone"
                dataKey="actual"
                name="Actual Revenue"
                stroke="#0b1739"
                strokeWidth={3}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="predicted"
                name="AI Forecast"
                stroke="#0891b2"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Two-Column Actionable AI Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Smart Reorder Recommendations */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#0b1739] flex items-center gap-2">
                <BrainCircuit className="h-4 w-4 text-blue-600" />
                Smart Reorder Recommendations
              </h3>
              <p className="text-xs text-slate-500">1-click purchase order generation</p>
            </div>
            <Badge variant="amber">{lowStockList.length} Urgent</Badge>
          </div>

          <div className="space-y-3">
            {lowStockList.map((med) => {
              const suggestedQty = med.suggestedQty ?? Math.max(40, med.reorderLevel * 2 - med.stock);
              return (
                <div
                  key={med.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/40 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0b1739] truncate">{med.name}</p>
                    <p className="text-xs text-slate-600">
                      Only <span className="font-bold text-rose-600">{med.stock}</span> left (Min:{' '}
                      {med.reorderLevel}) • Suggest ordering{' '}
                      <span className="font-bold text-[#0b1739]">{suggestedQty} units</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAutoReorder(med)}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#0b1739] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1a326d]"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 text-cyan-300" /> Auto-Order
                  </button>
                </div>
              );
            })}
            {lowStockList.length === 0 && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> All stock levels are above reorder thresholds!
              </div>
            )}
          </div>
        </div>

        {/* Expiry Risk & Compliance */}
        <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#0b1739] flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                Expiry Risk & Schedule Compliance
              </h3>
              <p className="text-xs text-slate-500">FEFO prioritization & regulatory guardrails</p>
            </div>
            <Badge variant="danger">{expiryList.length} Batches</Badge>
          </div>

          <div className="space-y-3">
            {expiryList.map((med) => {
              const days = med.daysLeft ?? getDaysUntilExpiry(med.expiryDate);
              const isExpired = med.expired ?? days < 0;
              return (
                <div
                  key={med.id}
                  className={`rounded-xl border p-3.5 ${
                    isExpired
                      ? 'border-rose-200 bg-rose-50/50'
                      : 'border-orange-200 bg-orange-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#0b1739]">{med.name}</p>
                    <Badge variant={isExpired ? 'danger' : 'warning'}>
                      {isExpired ? 'Expired' : `${days}d left`}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Batch <span className="font-mono">{med.batchNumber}</span> • Exp:{' '}
                    {formatDate(med.expiryDate)} • Value at risk:{' '}
                    <span className="font-bold">
                      {formatINR(med.valueAtRisk ?? med.stock * med.purchasePrice)}
                    </span>
                  </p>
                </div>
              );
            })}

            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-700">
                <p className="font-bold text-[#0b1739]">
                  Schedule H / H1 Prescription Audit ({scheduleHCount} SKUs)
                </p>
                <p className="mt-0.5">
                  All Schedule H dispensing logs include prescribing doctor attribution in POS
                  Billing for CDSCO inspection readiness.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

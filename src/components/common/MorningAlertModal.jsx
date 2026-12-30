import {
  AlertTriangle,
  ArrowRight,
  Clock,
  PackageX,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usePharmacy } from '../../context/PharmacyContext';
import { formatDate, formatINR, getDaysUntilExpiry } from '../../utils/formatters';
import Badge from './Badge';
import Modal from './Modal';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function MorningAlertModal({ isOpen, onClose }) {
  const { alertsSummary, aiInsights, medicines } = usePharmacy();
  const { user, canAccess } = useAuth();
  const navigate = useNavigate();

  const expired = alertsSummary?.expired || [];
  const expiringSoon = alertsSummary?.expiringSoon || [];
  const lowStock = alertsSummary?.lowStock || [];

  const predictedRequired = useMemo(() => {
    if (aiInsights?.reorderRecommendations?.length > 0) {
      return aiInsights.reorderRecommendations;
    }
    return medicines
      .filter((m) => getDaysUntilExpiry(m.expiryDate) >= 0 && m.stock <= m.reorderLevel)
      .map((m) => {
        const suggestedQty = Math.max(40, (m.reorderLevel || 20) * 2 - (m.stock || 0));
        const unitCost = Number(m.purchasePrice || 0);
        return {
          id: m.id,
          name: m.name,
          stock: m.stock,
          reorderLevel: m.reorderLevel,
          suggestedQty,
          estimatedCost: suggestedQty * unitCost,
        };
      });
  }, [aiInsights, medicines]);

  const greeting = getGreeting();
  const totalCount =
    expired.length + expiringSoon.length + lowStock.length + predictedRequired.length;

  const goTo = (path) => {
    onClose();
    navigate(path);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${greeting}, ${user?.name || 'User'} (${user?.shortRole || 'Staff'})`}
      subtitle={`Daily Pharmacy Emergency & Stock Briefing — ${formatDate(new Date().toISOString())}`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Top Summary Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-rose-700">
              <ShieldAlert className="h-3.5 w-3.5" /> Expired
            </div>
            <p className="mt-1 text-2xl font-extrabold text-rose-800">{expired.length}</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-amber-700">
              <Clock className="h-3.5 w-3.5" /> Expiring Soon
            </div>
            <p className="mt-1 text-2xl font-extrabold text-amber-800">{expiringSoon.length}</p>
          </div>
          <div className="rounded-xl border border-orange-200 bg-orange-50/80 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-orange-700">
              <PackageX className="h-3.5 w-3.5" /> Low Stock
            </div>
            <p className="mt-1 text-2xl font-extrabold text-orange-800">{lowStock.length}</p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-blue-700">
              <TrendingUp className="h-3.5 w-3.5" /> Predicted Reorder
            </div>
            <p className="mt-1 text-2xl font-extrabold text-blue-800">{predictedRequired.length}</p>
          </div>
        </div>

        {totalCount === 0 ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
            <p className="text-sm font-bold text-emerald-800">
              All inventory levels and expiry dates look healthy today.
            </p>
            <p className="mt-1 text-xs text-emerald-700">
              No expired batches, near-expiry alerts, or predicted shortages right now.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 1. Emergency: Expired Products */}
            {expired.length > 0 && (
              <section className="rounded-xl border border-rose-200 bg-white overflow-hidden">
                <div className="flex items-center justify-between bg-rose-50 px-4 py-2 border-b border-rose-200">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-800">
                    <AlertTriangle className="h-4 w-4" />
                    EMERGENCY: Expired Products (Do Not Sell)
                  </span>
                  <Badge variant="danger">{expired.length} batch(es)</Badge>
                </div>
                <div className="divide-y divide-rose-100 max-h-36 overflow-y-auto">
                  {expired.map((m) => (
                    <div key={m.id} className="flex items-center justify-between px-4 py-2 text-xs">
                      <div className="min-w-0 pr-2">
                        <p className="font-semibold text-[#0b1739] truncate">{m.name}</p>
                        <p className="text-[11px] text-slate-500">
                          Batch <span className="font-mono">{m.batchNumber}</span> • Expired{' '}
                          {formatDate(m.expiryDate)}
                        </p>
                      </div>
                      <Badge variant="danger">{m.stock} strips</Badge>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 2. Products Tending to Expire Soon */}
            {expiringSoon.length > 0 && (
              <section className="rounded-xl border border-amber-200 bg-white overflow-hidden">
                <div className="flex items-center justify-between bg-amber-50 px-4 py-2 border-b border-amber-200">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
                    <Clock className="h-4 w-4" />
                    Tending to Expire Soon (Within 30 Days)
                  </span>
                  <Badge variant="amber">{expiringSoon.length} batch(es)</Badge>
                </div>
                <div className="divide-y divide-amber-100 max-h-36 overflow-y-auto">
                  {expiringSoon.map((m) => {
                    const daysLeft = getDaysUntilExpiry(m.expiryDate);
                    return (
                      <div key={m.id} className="flex items-center justify-between px-4 py-2 text-xs">
                        <div className="min-w-0 pr-2">
                          <p className="font-semibold text-[#0b1739] truncate">{m.name}</p>
                          <p className="text-[11px] text-slate-500">
                            Batch <span className="font-mono">{m.batchNumber}</span> • Exp{' '}
                            {formatDate(m.expiryDate)} ({daysLeft}d left)
                          </p>
                        </div>
                        <Badge variant="amber">{m.stock} left</Badge>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 3. Low Stock Alerts */}
            {lowStock.length > 0 && (
              <section className="rounded-xl border border-orange-200 bg-white overflow-hidden">
                <div className="flex items-center justify-between bg-orange-50 px-4 py-2 border-b border-orange-200">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-800">
                    <PackageX className="h-4 w-4" />
                    Low Stock Alert
                  </span>
                  <Badge variant="amber">{lowStock.length} SKU(s)</Badge>
                </div>
                <div className="divide-y divide-orange-100 max-h-36 overflow-y-auto">
                  {lowStock.map((m) => (
                    <div key={m.id} className="flex items-center justify-between px-4 py-2 text-xs">
                      <div className="min-w-0 pr-2">
                        <p className="font-semibold text-[#0b1739] truncate">{m.name}</p>
                        <p className="text-[11px] text-slate-500">
                          Batch <span className="font-mono">{m.batchNumber}</span> • Reorder Level:{' '}
                          {m.reorderLevel}
                        </p>
                      </div>
                      <Badge variant="danger">{m.stock} left</Badge>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 4. Predicted Required Products */}
            {predictedRequired.length > 0 && (
              <section className="rounded-xl border border-blue-200 bg-white overflow-hidden">
                <div className="flex items-center justify-between bg-blue-50 px-4 py-2 border-b border-blue-200">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900">
                    <TrendingUp className="h-4 w-4" />
                    Predicted Required Products (Suggested Restock)
                  </span>
                  <Badge variant="info">{predictedRequired.length} item(s)</Badge>
                </div>
                <div className="divide-y divide-blue-100 max-h-36 overflow-y-auto">
                  {predictedRequired.map((rec) => (
                    <div key={rec.id} className="flex items-center justify-between px-4 py-2 text-xs">
                      <div className="min-w-0 pr-2">
                        <p className="font-semibold text-[#0b1739] truncate">{rec.name}</p>
                        <p className="text-[11px] text-slate-500">
                          Current: {rec.stock} • Reorder at {rec.reorderLevel} • Est. Cost:{' '}
                          {formatINR(rec.estimatedCost || 0)}
                        </p>
                      </div>
                      <Badge variant="info">Order +{rec.suggestedQty}</Badge>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap gap-2">
            {canAccess('/inventory') && (
              <button
                type="button"
                onClick={() => goTo('/inventory')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-[#0b1739] hover:bg-slate-100"
              >
                Open Inventory <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {canAccess('/ai-insights') && (
              <button
                type="button"
                onClick={() => goTo('/ai-insights')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100"
              >
                AI Insights &amp; Reorder <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {canAccess('/suppliers') && (
              <button
                type="button"
                onClick={() => goTo('/suppliers')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                Create PO <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#0b1739] px-5 py-2 text-xs font-bold text-white hover:bg-[#1a326d] transition-colors"
          >
            Got It, Continue
          </button>
        </div>
      </div>
    </Modal>
  );
}

import {
  AlertCircle,
  ArrowDownUp,
  Boxes,
  Clock,
  History,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import StatCard from '../components/common/StatCard';
import { useNotification } from '../context/NotificationContext';
import { usePharmacy } from '../context/PharmacyContext';
import {
  formatDate,
  formatDateTime,
  formatINR,
  getDaysUntilExpiry,
  getStockStatus,
} from '../utils/formatters';

export default function Inventory() {
  const {
    medicines,
    inventoryLogs,
    alertsSummary,
    adjustStock,
    createPurchaseOrder,
  } = usePharmacy();
  const { notify } = useNotification();

  const [tab, setTab] = useState('all'); // all | low | expiring | expired | logs
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustType, setAdjustType] = useState('STOCK_IN');
  const [adjustQty, setAdjustQty] = useState(10);
  const [adjustReason, setAdjustReason] = useState('');

  const totalUnits = useMemo(
    () => medicines.reduce((acc, m) => acc + m.stock, 0),
    [medicines]
  );

  const displayedList = useMemo(() => {
    if (tab === 'low') return alertsSummary.lowStock;
    if (tab === 'expiring') return alertsSummary.expiringSoon;
    if (tab === 'expired') return alertsSummary.expired;
    return medicines;
  }, [tab, medicines, alertsSummary]);

  const handleOpenAdjust = (med) => {
    setAdjustTarget(med);
    setAdjustType('STOCK_IN');
    setAdjustQty(10);
    setAdjustReason('');
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const qty = Math.abs(Number(adjustQty) || 0);
    if (qty === 0) return;
    const delta = adjustType === 'STOCK_IN' ? qty : -qty;
    try {
      await adjustStock(
        adjustTarget.id,
        delta,
        adjustType,
        adjustReason || (adjustType === 'STOCK_IN' ? 'Manual restock' : 'Stock write-off / return')
      );
      notify({
        title: 'Stock Adjusted',
        message: `${adjustTarget.name} updated by ${delta > 0 ? `+${delta}` : delta} units in database.`,
        type: 'success',
      });
      setAdjustTarget(null);
    } catch (err) {
      notify({ title: 'Adjustment Failed', message: err.message || 'Could not adjust stock.', type: 'error' });
    }
  };

  const handleQuickPO = async (med) => {
    const orderQty = Math.max(30, med.reorderLevel * 2);
    try {
      await createPurchaseOrder({
        supplierId: med.supplierId,
        itemsSummary: `${med.name} (${orderQty} units)`,
        totalAmount: orderQty * med.purchasePrice,
      });
      notify({
        title: 'Purchase Order Created',
        message: `Restock PO raised for ${orderQty} units of ${med.name}.`,
        type: 'info',
      });
    } catch (err) {
      notify({ title: 'PO Failed', message: err.message || 'Could not create purchase order.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Stock Units"
          value={totalUnits}
          subtitle={`Across ${medicines.length} active batches`}
          icon={Boxes}
          accent="navy"
          onClick={() => setTab('all')}
        />
        <StatCard
          title="Low Stock SKUs"
          value={alertsSummary.lowStock.length}
          subtitle="Below minimum reorder threshold"
          icon={ArrowDownUp}
          accent="amber"
          onClick={() => setTab('low')}
        />
        <StatCard
          title="Expiring (<= 30 Days)"
          value={alertsSummary.expiringSoon.length}
          subtitle="Prioritize clearance / FEFO"
          icon={Clock}
          accent="amber"
          onClick={() => setTab('expiring')}
        />
        <StatCard
          title="Expired Batches"
          value={alertsSummary.expired.length}
          subtitle="Quarantine & return to distributor"
          icon={AlertCircle}
          accent="rose"
          onClick={() => setTab('expired')}
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-2 border border-slate-200/80 shadow-xs">
        {[
          { id: 'all', label: `All Batches (${medicines.length})` },
          { id: 'low', label: `Low Stock (${alertsSummary.lowStock.length})` },
          { id: 'expiring', label: `Expiring <= 30d (${alertsSummary.expiringSoon.length})` },
          { id: 'expired', label: `Expired (${alertsSummary.expired.length})` },
          { id: 'logs', label: `Movement Ledger (${inventoryLogs.length})`, icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                tab === t.id
                  ? 'bg-[#0b1739] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5" />}
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {tab === 'logs' ? (
        <div className="overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Medicine & Batch</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold text-right">Qty Change</th>
                  <th className="px-4 py-3 font-semibold">Reason</th>
                  <th className="px-4 py-3 font-semibold">Performed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inventoryLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDateTime(log.date)}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0b1739]">{log.medicineName}</p>
                      <p className="font-mono text-[11px] text-slate-400">{log.batchNumber}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          log.type === 'STOCK_IN'
                            ? 'success'
                            : log.type === 'SALE'
                            ? 'info'
                            : 'warning'
                        }
                      >
                        {log.type}
                      </Badge>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold ${
                        log.qtyChange > 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {log.qtyChange > 0 ? `+${log.qtyChange}` : log.qtyChange}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{log.reason}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{log.performedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Medicine</th>
                  <th className="px-4 py-3 font-semibold">Batch / Rack</th>
                  <th className="px-4 py-3 font-semibold">Expiry Countdown</th>
                  <th className="px-4 py-3 font-semibold text-right">On Hand</th>
                  <th className="px-4 py-3 font-semibold text-right">Valuation</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedList.map((med) => {
                  const status = getStockStatus(med);
                  const days = getDaysUntilExpiry(med.expiryDate);
                  return (
                    <tr key={med.id} className="hover:bg-blue-50/20">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0b1739]">{med.name}</p>
                        <p className="text-xs text-slate-500">{med.manufacturer}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-semibold text-slate-700">
                          {med.batchNumber}
                        </p>
                        <p className="text-[11px] text-slate-400">Rack {med.rackLocation}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-slate-700">{formatDate(med.expiryDate)}</p>
                        <p className={days <= 30 ? 'text-rose-600 font-semibold' : 'text-slate-400'}>
                          {days < 0 ? `${Math.abs(days)}d overdue` : `${days} days left`}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-bold text-[#0b1739]">{med.stock}</span>
                        <span className="block text-[10px] text-slate-400">
                          Reorder @ {med.reorderLevel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-700">
                        {formatINR(med.stock * med.purchasePrice)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={status.variant} dot>
                          {status.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenAdjust(med)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0b1739] hover:bg-slate-50"
                          >
                            Adjust
                          </button>
                          {med.stock <= med.reorderLevel && (
                            <button
                              type="button"
                              onClick={() => handleQuickPO(med)}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                              <ShoppingBag className="h-3 w-3" /> Restock PO
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {displayedList.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                      No batches in this category.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      <Modal
        isOpen={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={`Adjust Stock — ${adjustTarget?.name || ''}`}
        subtitle={`Current Stock: ${adjustTarget?.stock ?? 0} units • Batch ${adjustTarget?.batchNumber || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAdjustType('STOCK_IN')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold border ${
                adjustType === 'STOCK_IN'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              <Plus className="h-4 w-4" /> Stock In (+)
            </button>
            <button
              type="button"
              onClick={() => setAdjustType('ADJUSTMENT')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold border ${
                adjustType === 'ADJUSTMENT'
                  ? 'bg-rose-50 border-rose-500 text-rose-700'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              <Minus className="h-4 w-4" /> Write-Off / Out (-)
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity</label>
            <input
              type="number"
              min="1"
              required
              value={adjustQty}
              onChange={(e) => setAdjustQty(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reason / Note</label>
            <input
              type="text"
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder="e.g. Damaged strip, Expiry return, Bonus stock"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAdjustTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#0b1739] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1a326d]"
            >
              Apply Adjustment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

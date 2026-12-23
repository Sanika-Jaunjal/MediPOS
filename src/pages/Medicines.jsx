import {
  Download,
  Edit3,
  Eye,
  Filter,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import Badge from '../components/common/Badge';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import { useNotification } from '../context/NotificationContext';
import { usePharmacy } from '../context/PharmacyContext';
import { exportToCSV, formatDate, formatINR, getStockStatus } from '../utils/formatters';

const CATEGORIES = [
  'All',
  'Analgesics',
  'Antibiotics',
  'Cardiac',
  'Diabetic',
  'Gastrointestinal',
  'Respiratory',
  'Vitamins & Supplements',
  'General',
];

const EMPTY_FORM = {
  name: '',
  genericName: '',
  manufacturer: '',
  category: 'Analgesics',
  schedule: 'OTC',
  batchNumber: '',
  barcode: '',
  hsnCode: '30049099',
  packSize: '10 Tablets / Strip',
  stock: 50,
  reorderLevel: 20,
  mrp: '',
  purchasePrice: '',
  gstRate: 12,
  expiryDate: '2028-06-30',
  supplierId: 'sup-1',
  rackLocation: 'A-01',
};

export default function Medicines() {
  const { medicines, suppliers, addMedicine, updateMedicine, deleteMedicine, globalSearch } =
    usePharmacy();
  const { notify } = useNotification();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [scheduleFilter, setScheduleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMed, setEditingMed] = useState(null);
  const [viewingMed, setViewingMed] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const effectiveSearch = (search || globalSearch).trim().toLowerCase();

  const filteredMedicines = useMemo(() => {
    return medicines.filter((m) => {
      const matchesQuery =
        !effectiveSearch ||
        m.name.toLowerCase().includes(effectiveSearch) ||
        m.genericName.toLowerCase().includes(effectiveSearch) ||
        m.batchNumber.toLowerCase().includes(effectiveSearch) ||
        (m.barcode && m.barcode.includes(effectiveSearch));

      const matchesCategory = categoryFilter === 'All' || m.category === categoryFilter;
      const matchesSchedule = scheduleFilter === 'All' || m.schedule === scheduleFilter;
      const st = getStockStatus(m);
      const matchesStatus = statusFilter === 'All' || st.code === statusFilter;

      return matchesQuery && matchesCategory && matchesSchedule && matchesStatus;
    });
  }, [medicines, effectiveSearch, categoryFilter, scheduleFilter, statusFilter]);

  const openAddModal = () => {
    setEditingMed(null);
    setForm({ ...EMPTY_FORM, supplierId: suppliers[0]?.id || 'sup-1' });
    setIsFormOpen(true);
  };

  const openEditModal = (med) => {
    setEditingMed(med);
    setForm({ ...med });
    setIsFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.batchNumber.trim() || !form.mrp) {
      notify({ title: 'Validation Error', message: 'Please fill Medicine Name, Batch No, and MRP.', type: 'error' });
      return;
    }

    try {
      if (editingMed) {
        await updateMedicine(editingMed.id, form);
        notify({ title: 'Medicine Updated', message: `${form.name} details saved to database.`, type: 'success' });
      } else {
        await addMedicine(form);
        notify({ title: 'Medicine Added', message: `${form.name} saved to database.`, type: 'success' });
      }
      setIsFormOpen(false);
    } catch (err) {
      notify({ title: 'Save Failed', message: err.message || 'Could not save medicine.', type: 'error' });
    }
  };

  const handleDelete = async (med) => {
    try {
      await deleteMedicine(med.id);
      notify({ title: 'Medicine Removed', message: `${med.name} deleted from database.`, type: 'warning' });
    } catch (err) {
      notify({ title: 'Delete Failed', message: err.message || 'Could not delete medicine.', type: 'error' });
    }
  };

  const handleExport = () => {
    exportToCSV(
      'medipos-medicines-catalog.csv',
      ['Name', 'Generic', 'Manufacturer', 'Category', 'Schedule', 'Batch', 'Stock', 'MRP', 'GST%', 'Expiry'],
      filteredMedicines.map((m) => [
        m.name,
        m.genericName,
        m.manufacturer,
        m.category,
        m.schedule,
        m.batchNumber,
        m.stock,
        m.mrp,
        m.gstRate,
        m.expiryDate,
      ])
    );
    notify({ title: 'Export Complete', message: 'Medicine catalog downloaded as CSV.', type: 'info' });
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brand, generic, batch, or barcode..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400 hidden sm:block" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>

            <select
              value={scheduleFilter}
              onChange={(e) => setScheduleFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="All">All Schedules</option>
              <option value="OTC">OTC</option>
              <option value="Schedule H">Schedule H</option>
              <option value="Schedule H1">Schedule H1</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="IN_STOCK">In Stock</option>
              <option value="LOW_STOCK">Low Stock</option>
              <option value="EXPIRING_SOON">Expiring Soon</option>
              <option value="EXPIRED">Expired</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1739] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1a326d] transition-colors"
          >
            <Plus className="h-4 w-4 text-cyan-300" />
            Add Medicine
          </button>
        </div>
      </div>

      {/* Table */}
      {filteredMedicines.length === 0 ? (
        <EmptyState
          title="No medicines match your filters"
          description="Try clearing your search query or adjusting the category/status filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('All');
                setScheduleFilter('All');
                setStatusFilter('All');
              }}
              className="rounded-xl bg-[#0b1739] px-4 py-2 text-xs font-semibold text-white"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Medicine & Generic</th>
                  <th className="px-4 py-3 font-semibold">Category / Schedule</th>
                  <th className="px-4 py-3 font-semibold">Batch & Rack</th>
                  <th className="px-4 py-3 font-semibold">Expiry</th>
                  <th className="px-4 py-3 font-semibold text-right">Stock</th>
                  <th className="px-4 py-3 font-semibold text-right">MRP (GST)</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMedicines.map((med) => {
                  const status = getStockStatus(med);
                  return (
                    <tr key={med.id} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0b1739]">{med.name}</p>
                        <p className="text-xs text-slate-500">{med.genericName}</p>
                        <p className="text-[11px] text-slate-400">{med.manufacturer}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-slate-700">{med.category}</p>
                        <Badge
                          variant={med.schedule === 'OTC' ? 'neutral' : 'info'}
                          className="mt-1"
                        >
                          {med.schedule}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-semibold text-slate-700">
                          {med.batchNumber}
                        </p>
                        <p className="text-[11px] text-slate-500">Rack {med.rackLocation || '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {formatDate(med.expiryDate)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-bold text-[#0b1739]">{med.stock}</span>
                        <span className="block text-[10px] text-slate-400">
                          Min: {med.reorderLevel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-bold text-[#0b1739]">{formatINR(med.mrp)}</span>
                        <span className="block text-[10px] text-slate-400">
                          GST {med.gstRate}% • Cost {formatINR(med.purchasePrice)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={status.variant} dot>
                          {status.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingMed(med)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0b1739]"
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(med)}
                            className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                            title="Edit Medicine"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(med)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Delete Medicine"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Medicine Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingMed ? `Edit ${editingMed.name}` : 'Add New Medicine'}
        subtitle="Enter drug master details, HSN/GST, and batch stock information"
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Brand Name *</label>
            <input
              required
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Dolo 650mg Tablet"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Generic Composition *
            </label>
            <input
              required
              type="text"
              value={form.genericName}
              onChange={(e) => setForm({ ...form, genericName: e.target.value })}
              placeholder="e.g. Paracetamol IP 650mg"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Manufacturer</label>
            <input
              type="text"
              value={form.manufacturer}
              onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
              placeholder="e.g. Micro Labs Ltd"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Batch Number *</label>
            <input
              required
              type="text"
              value={form.batchNumber}
              onChange={(e) => setForm({ ...form, batchNumber: e.target.value.toUpperCase() })}
              placeholder="e.g. DL26A104"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date *</label>
            <input
              required
              type="date"
              value={form.expiryDate}
              onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">MRP (₹) *</label>
            <input
              required
              type="number"
              step="0.01"
              value={form.mrp}
              onChange={(e) => setForm({ ...form, mrp: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Purchase Price (₹)
            </label>
            <input
              type="number"
              step="0.01"
              value={form.purchasePrice}
              onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Current Stock</label>
            <input
              type="number"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reorder Level</label>
            <input
              type="number"
              value={form.reorderLevel}
              onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Schedule Type</label>
            <select
              value={form.schedule}
              onChange={(e) => setForm({ ...form, schedule: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="OTC">OTC</option>
              <option value="Schedule H">Schedule H</option>
              <option value="Schedule H1">Schedule H1</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">GST Rate (%)</label>
            <select
              value={form.gstRate}
              onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value={5}>5% GST</option>
              <option value={12}>12% GST</option>
              <option value={18}>18% GST</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Barcode / EAN-13</label>
            <input
              type="text"
              value={form.barcode}
              onChange={(e) => setForm({ ...form, barcode: e.target.value })}
              placeholder="8901234500199"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Rack Location</label>
            <input
              type="text"
              value={form.rackLocation}
              onChange={(e) => setForm({ ...form, rackLocation: e.target.value })}
              placeholder="e.g. A-04"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#0b1739] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1a326d]"
            >
              {editingMed ? 'Save Changes' : 'Add to Catalog'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Details Modal */}
      <Modal
        isOpen={Boolean(viewingMed)}
        onClose={() => setViewingMed(null)}
        title={viewingMed?.name || ''}
        subtitle={viewingMed?.genericName}
        maxWidth="max-w-lg"
      >
        {viewingMed && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 border border-slate-200/70">
              <div>
                <p className="text-[11px] text-slate-500">Manufacturer</p>
                <p className="font-semibold text-[#0b1739]">{viewingMed.manufacturer}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Batch Number</p>
                <p className="font-mono font-semibold text-[#0b1739]">{viewingMed.batchNumber}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">HSN Code</p>
                <p className="font-mono font-semibold text-[#0b1739]">{viewingMed.hsnCode}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Barcode</p>
                <p className="font-mono font-semibold text-[#0b1739]">{viewingMed.barcode || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Pack Size</p>
                <p className="font-semibold text-[#0b1739]">{viewingMed.packSize}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Rack Location</p>
                <p className="font-semibold text-[#0b1739]">{viewingMed.rackLocation}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">MRP / Purchase</p>
                <p className="font-semibold text-[#0b1739]">
                  {formatINR(viewingMed.mrp)} / {formatINR(viewingMed.purchasePrice)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Expiry Date</p>
                <p className="font-semibold text-[#0b1739]">{formatDate(viewingMed.expiryDate)}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

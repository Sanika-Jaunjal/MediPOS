import {
  Building2,
  Edit3,
  Mail,
  MapPin,
  Phone,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import { useNotification } from '../context/NotificationContext';
import { usePharmacy } from '../context/PharmacyContext';
import { formatDate, formatINR } from '../utils/formatters';

const EMPTY_SUPPLIER = {
  name: '',
  contactPerson: '',
  phone: '',
  email: '',
  city: '',
  gstin: '',
  drugLicense: '',
  paymentTerms: 'Net 30 Days',
  rating: 4.5,
};

export default function Suppliers() {
  const {
    suppliers,
    purchaseOrders,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    createPurchaseOrder,
    updatePurchaseOrderStatus,
  } = usePharmacy();
  const { notify } = useNotification();

  const [tab, setTab] = useState('suppliers'); // suppliers | orders
  const [isSupModalOpen, setIsSupModalOpen] = useState(false);
  const [editingSup, setEditingSup] = useState(null);
  const [supForm, setSupForm] = useState(EMPTY_SUPPLIER);

  const [isPoModalOpen, setIsPoModalOpen] = useState(false);
  const [poForm, setPoForm] = useState({
    supplierId: suppliers[0]?.id || 'sup-1',
    itemsSummary: '',
    totalAmount: '',
    expectedDate: '',
  });

  const openAddSup = () => {
    setEditingSup(null);
    setSupForm(EMPTY_SUPPLIER);
    setIsSupModalOpen(true);
  };

  const openEditSup = (sup) => {
    setEditingSup(sup);
    setSupForm({ ...sup });
    setIsSupModalOpen(true);
  };

  const handleSaveSupplier = async (e) => {
    e.preventDefault();
    try {
      if (editingSup) {
        await updateSupplier(editingSup.id, supForm);
        notify({ title: 'Supplier Updated', message: `${supForm.name} saved to database.`, type: 'success' });
      } else {
        await addSupplier(supForm);
        notify({ title: 'Supplier Added', message: `${supForm.name} saved to database.`, type: 'success' });
      }
      setIsSupModalOpen(false);
    } catch (err) {
      notify({ title: 'Save Failed', message: err.message || 'Could not save supplier.', type: 'error' });
    }
  };

  const handleCreatePO = async (e) => {
    e.preventDefault();
    try {
      const po = await createPurchaseOrder(poForm);
      notify({
        title: 'Purchase Order Raised',
        message: `${po.poNumber} saved to database for ${po.supplierName}.`,
        type: 'success',
      });
      setIsPoModalOpen(false);
      setTab('orders');
    } catch (err) {
      notify({ title: 'PO Failed', message: err.message || 'Could not create purchase order.', type: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-white p-3 border border-slate-200/80 shadow-xs">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('suppliers')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              tab === 'suppliers'
                ? 'bg-[#0b1739] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Authorized Distributors ({suppliers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              tab === 'orders'
                ? 'bg-[#0b1739] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            Purchase Orders ({purchaseOrders.length})
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setPoForm({
                supplierId: suppliers[0]?.id || '',
                itemsSummary: '',
                totalAmount: '',
                expectedDate: '',
              });
              setIsPoModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0b1739] hover:bg-slate-50"
          >
            <ShoppingBag className="h-4 w-4 text-blue-600" /> New Purchase Order
          </button>
          <button
            type="button"
            onClick={openAddSup}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1739] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a326d]"
          >
            <Plus className="h-4 w-4 text-cyan-300" /> Add Supplier
          </button>
        </div>
      </div>

      {tab === 'suppliers' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {suppliers.map((sup) => (
            <div
              key={sup.id}
              className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#0b1739]">{sup.name}</h3>
                    <p className="text-xs text-slate-500">Contact: {sup.contactPerson}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700 border border-amber-200">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    {sup.rating}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-slate-400" /> {sup.phone}
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-slate-400" /> {sup.email}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" /> {sup.city}
                  </p>
                </div>

                <div className="mt-4 rounded-xl bg-slate-50 p-3 text-[11px] space-y-1 border border-slate-200/60">
                  <p>
                    <span className="text-slate-400">GSTIN:</span>{' '}
                    <span className="font-mono font-semibold text-[#0b1739]">{sup.gstin}</span>
                  </p>
                  <p>
                    <span className="text-slate-400">Drug License:</span>{' '}
                    <span className="font-mono font-semibold text-[#0b1739]">{sup.drugLicense}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <Badge variant="info">{sup.paymentTerms}</Badge>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditSup(sup)}
                    className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteSupplier(sup.id);
                        notify({ title: 'Supplier Removed', message: `${sup.name} deleted from database.`, type: 'warning' });
                      } catch (err) {
                        notify({ title: 'Delete Failed', message: err.message || 'Could not delete supplier.', type: 'error' });
                      }
                    }}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">PO Number</th>
                  <th className="px-4 py-3 font-semibold">Distributor</th>
                  <th className="px-4 py-3 font-semibold">Items Summary</th>
                  <th className="px-4 py-3 font-semibold">Expected Delivery</th>
                  <th className="px-4 py-3 font-semibold text-right">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchaseOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-[#0b1739]">{po.poNumber}</td>
                    <td className="px-4 py-3 font-medium text-slate-700">{po.supplierName}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{po.itemsSummary}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDate(po.expectedDate)}</td>
                    <td className="px-4 py-3 text-right font-bold text-[#0b1739]">
                      {formatINR(po.totalAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={po.status}
                        onChange={async (e) => {
                          const nextStatus = e.target.value;
                          try {
                            await updatePurchaseOrderStatus(po.id, nextStatus);
                            notify({
                              title: 'PO Status Updated',
                              message: `${po.poNumber} marked as ${nextStatus}.`,
                              type: 'info',
                            });
                          } catch (err) {
                            notify({ title: 'Update Failed', message: err.message || 'Could not update PO status.', type: 'error' });
                          }
                        }}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-[#0b1739]"
                      >
                        <option value="Ordered">Ordered</option>
                        <option value="In Transit">In Transit</option>
                        <option value="Delivered">Delivered</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Supplier Form Modal */}
      <Modal
        isOpen={isSupModalOpen}
        onClose={() => setIsSupModalOpen(false)}
        title={editingSup ? `Edit ${editingSup.name}` : 'Add Authorized Distributor'}
      >
        <form onSubmit={handleSaveSupplier} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Company Name *</label>
            <input
              required
              type="text"
              value={supForm.name}
              onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Person *</label>
            <input
              required
              type="text"
              value={supForm.contactPerson}
              onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone *</label>
            <input
              required
              type="text"
              value={supForm.phone}
              onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={supForm.email}
              onChange={(e) => setSupForm({ ...supForm, email: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
            <input
              type="text"
              value={supForm.city}
              onChange={(e) => setSupForm({ ...supForm, city: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN *</label>
            <input
              required
              type="text"
              value={supForm.gstin}
              onChange={(e) => setSupForm({ ...supForm, gstin: e.target.value.toUpperCase() })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Drug License No. *</label>
            <input
              required
              type="text"
              value={supForm.drugLicense}
              onChange={(e) => setSupForm({ ...supForm, drugLicense: e.target.value.toUpperCase() })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsSupModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#0b1739] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1a326d]"
            >
              Save Supplier
            </button>
          </div>
        </form>
      </Modal>

      {/* Purchase Order Modal */}
      <Modal
        isOpen={isPoModalOpen}
        onClose={() => setIsPoModalOpen(false)}
        title="Create Purchase Order"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreatePO} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Distributor</label>
            <select
              value={poForm.supplierId}
              onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Medicines & Quantities *
            </label>
            <input
              required
              type="text"
              value={poForm.itemsSummary}
              onChange={(e) => setPoForm({ ...poForm, itemsSummary: e.target.value })}
              placeholder="e.g. Dolo 650 (50), Augmentin 625 (30)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Estimated Amount (₹) *
            </label>
            <input
              required
              type="number"
              value={poForm.totalAmount}
              onChange={(e) => setPoForm({ ...poForm, totalAmount: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Expected Delivery Date
            </label>
            <input
              type="date"
              value={poForm.expectedDate}
              onChange={(e) => setPoForm({ ...poForm, expectedDate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsPoModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#0b1739] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1a326d]"
            >
              Send Purchase Order
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

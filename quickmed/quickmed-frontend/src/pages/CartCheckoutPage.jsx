import { useEffect, useState } from 'react';
import {
  FileText,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  Store,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import { useCart } from '../context/CartContext';
import { formatINR, quickmedApi } from '../services/api';

export default function CartCheckoutPage() {
  const { cart, updateItem, removeItem, clearCart, refreshCart } = useCart();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [manualAddress, setManualAddress] = useState({
    recipientName: '',
    recipientPhone: '',
    deliveryAddress: '',
    deliveryCity: '',
    deliveryPostalCode: '',
  });
  const [prescriptions, setPrescriptions] = useState([]);
  const [selectedRxId, setSelectedRxId] = useState('');
  const [rxFile, setRxFile] = useState(null);
  const [rxDoctor, setRxDoctor] = useState('');
  const [uploadingRx, setUploadingRx] = useState(false);

  const [paymentMode, setPaymentMode] = useState('COD');
  const [orderNotes, setOrderNotes] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    refreshCart();
    quickmedApi.getAddresses().then((res) => {
      const list = res?.data || [];
      setAddresses(list);
      const def = list.find((a) => a.default) || list[0];
      if (def) setSelectedAddressId(String(def.id));
    }).catch(() => {});
    quickmedApi.getPrescriptions().then((res) => {
      const list = (res?.data || []).filter((p) => p.status !== 'REJECTED');
      setPrescriptions(list);
      if (list[0]) setSelectedRxId(String(list[0].id));
    }).catch(() => {});
  }, [refreshCart]);

  const handleUploadRx = async () => {
    if (!rxFile) return;
    setUploadingRx(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', rxFile);
      if (cart.pharmacyId) fd.append('pharmacyId', String(cart.pharmacyId));
      if (rxDoctor.trim()) fd.append('doctorName', rxDoctor.trim());
      const res = await quickmedApi.uploadPrescription(fd);
      const uploaded = res?.data;
      if (uploaded) {
        setPrescriptions((prev) => [uploaded, ...prev]);
        setSelectedRxId(String(uploaded.id));
        setRxFile(null);
        setRxDoctor('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingRx(false);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');
    if (cart.requiresPrescription && !selectedRxId) {
      setError('Please upload or select a valid prescription for Schedule H / Rx items in your cart.');
      return;
    }
    const payload = {
      paymentMode,
      orderNotes: orderNotes.trim() || undefined,
      prescriptionId: selectedRxId ? Number(selectedRxId) : undefined,
    };
    if (selectedAddressId) {
      payload.addressId = Number(selectedAddressId);
    } else {
      if (!manualAddress.recipientName || !manualAddress.recipientPhone || !manualAddress.deliveryAddress) {
        setError('Select a saved address or complete the delivery address fields.');
        return;
      }
      Object.assign(payload, manualAddress);
    }

    setPlacing(true);
    try {
      const res = await quickmedApi.checkout(payload);
      await refreshCart();
      navigate(`/orders/${res.data.id}?confirmed=1`);
    } catch (err) {
      setError(err.message);
    } finally {
      setPlacing(false);
    }
  };

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <ShoppingCart className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-extrabold text-slate-900">Your cart is empty</h1>
        <p className="text-sm text-slate-500">Browse live medicines from verified MediPOS pharmacies near you.</p>
        <Link to="/medicines" className="inline-flex rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-700">
          Browse Medicines
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Shopping Cart &amp; Checkout</h1>
          <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
            <Store className="h-3.5 w-3.5 text-teal-600" />
            Fulfilled by <strong className="text-slate-700">{cart.pharmacyName}</strong> ({cart.pharmacyAddress})
          </p>
        </div>
        <button
          type="button"
          onClick={() => clearCart()}
          className="text-xs font-semibold text-rose-600 hover:underline inline-flex items-center gap-1"
        >
          <Trash2 className="h-3.5 w-3.5" /> Clear Cart
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Items + Address + Rx */}
        <div className="lg:col-span-2 space-y-6">
          {/* Cart Items */}
          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {cart.items.map((item) => (
              <div key={item.itemId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/pharmacies/${cart.pharmacyId}/medicines/${item.medicineId}`}
                      className="text-sm font-bold text-slate-900 hover:text-teal-700 truncate"
                    >
                      {item.name}
                    </Link>
                    {item.requiresPrescription && (
                      <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">Rx</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{item.packSize} • {formatINR(item.unitMrp)} / unit</p>
                  <p className="text-[11px] text-slate-400">Live available: {item.availableStock}</p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="flex items-center rounded-xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() =>
                        item.quantity <= 1 ? removeItem(item.itemId) : updateItem(item.itemId, item.quantity - 1)
                      }
                      className="p-2 text-slate-600 hover:bg-slate-50"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      disabled={item.quantity >= item.availableStock}
                      onClick={() => updateItem(item.itemId, item.quantity + 1)}
                      className="p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="w-20 text-right text-sm font-bold text-slate-900">{formatINR(item.lineTotal)}</p>
                  <button
                    type="button"
                    onClick={() => removeItem(item.itemId)}
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Delivery Address */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-teal-600" /> Delivery Address
              </h2>
              <Link to="/profile" className="text-xs font-semibold text-teal-700 hover:underline">
                Manage Saved Addresses
              </Link>
            </div>

            {addresses.length > 0 && (
              <div className="space-y-2">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                      selectedAddressId === String(addr.id)
                        ? 'border-teal-500 bg-teal-50/40'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddressId === String(addr.id)}
                      onChange={() => setSelectedAddressId(String(addr.id))}
                      className="mt-1 text-teal-600"
                    />
                    <div className="text-xs">
                      <p className="font-bold text-slate-900">
                        {addr.label} • {addr.recipientName} ({addr.phone})
                      </p>
                      <p className="text-slate-600">
                        {addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ''}, {addr.city} - {addr.postalCode}
                      </p>
                    </div>
                  </label>
                ))}
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer pt-1">
                  <input
                    type="radio"
                    name="address"
                    checked={selectedAddressId === ''}
                    onChange={() => setSelectedAddressId('')}
                  />
                  Enter a different address for this order
                </label>
              </div>
            )}

            {selectedAddressId === '' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <input
                  type="text"
                  placeholder="Recipient Name"
                  value={manualAddress.recipientName}
                  onChange={(e) => setManualAddress({ ...manualAddress, recipientName: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={manualAddress.recipientPhone}
                  onChange={(e) => setManualAddress({ ...manualAddress, recipientPhone: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Full Street Address"
                  value={manualAddress.deliveryAddress}
                  onChange={(e) => setManualAddress({ ...manualAddress, deliveryAddress: e.target.value })}
                  className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="City"
                  value={manualAddress.deliveryCity}
                  onChange={(e) => setManualAddress({ ...manualAddress, deliveryCity: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="PIN Code"
                  value={manualAddress.deliveryPostalCode}
                  onChange={(e) => setManualAddress({ ...manualAddress, deliveryPostalCode: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>

          {/* Prescription Section */}
          <div className={`rounded-2xl border p-5 space-y-4 ${cart.requiresPrescription ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200 bg-white'}`}>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="h-4 w-4 text-amber-700" />
              Prescription {cart.requiresPrescription ? '(Required for Schedule H items)' : '(Optional)'}
            </h2>

            {prescriptions.length > 0 && (
              <select
                value={selectedRxId}
                onChange={(e) => setSelectedRxId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="">-- Select uploaded prescription --</option>
                {prescriptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.originalFilename} ({p.status}){p.doctorName ? ` — ${p.doctorName}` : ''}
                  </option>
                ))}
              </select>
            )}

            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setRxFile(e.target.files?.[0] || null)}
                className="text-xs flex-1"
              />
              <input
                type="text"
                placeholder="Doctor name (optional)"
                value={rxDoctor}
                onChange={(e) => setRxDoctor(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                disabled={!rxFile || uploadingRx}
                onClick={handleUploadRx}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                <UploadCloud className="h-4 w-4" />
                {uploadingRx ? 'Uploading...' : 'Upload'}
              </button>
            </div>
            {selectedRxId && (
              <div className="flex items-center gap-2 text-xs text-slate-600">
                Selected Rx status:{' '}
                <StatusBadge status={prescriptions.find((p) => String(p.id) === selectedRxId)?.status || 'PENDING_REVIEW'} />
              </div>
            )}
          </div>
        </div>

        {/* Right: Summary & Payment */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5 h-fit sticky top-20">
          <h2 className="text-base font-bold text-slate-900">Order Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Items Subtotal</span>
              <span>{formatINR(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-500 text-xs">
              <span>GST (included in MRP)</span>
              <span>{formatINR(cart.gstAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Delivery Fee</span>
              <span>{Number(cart.deliveryFee) === 0 ? <strong className="text-emerald-600">FREE</strong> : formatINR(cart.deliveryFee)}</span>
            </div>
            <div className="border-t border-slate-100 pt-2 flex justify-between text-base font-extrabold text-slate-900">
              <span>Total Payable</span>
              <span>{formatINR(cart.totalAmount)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">Payment Mode</label>
            <div className="grid grid-cols-3 gap-2">
              {['COD', 'UPI', 'CARD'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentMode(mode)}
                  className={`rounded-xl border py-2 text-xs font-bold transition-colors ${
                    paymentMode === mode
                      ? 'border-teal-600 bg-teal-50 text-teal-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Order Notes (optional)</label>
            <textarea
              rows={2}
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder="Delivery instructions..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={placing}
            className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-60 transition-colors"
          >
            {placing ? 'Placing Order...' : `Place Order • ${formatINR(cart.totalAmount)}`}
          </button>
        </div>
      </form>
    </div>
  );
}

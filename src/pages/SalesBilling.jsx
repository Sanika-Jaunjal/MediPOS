import {
  ArrowDownLeft,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  CreditCard,
  HandCoins,
  History,
  Minus,
  Plus,
  Printer,
  ReceiptIndianRupee,
  Search,
  ShoppingCart,
  Trash2,
  VideoOff,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import ZxingBarcodeScanner from '../components/common/ZxingBarcodeScanner';
import { useNotification } from '../context/NotificationContext';
import { usePharmacy } from '../context/PharmacyContext';
import {
  calculateGSTBreakdown,
  formatDate,
  formatDateTime,
  formatINR,
  getDaysUntilExpiry,
} from '../utils/formatters';

export default function SalesBilling() {
  const {
    medicines,
    invoices,
    udharRecords,
    createInvoice,
    addUdharRecord,
    payUdharRecord,
    deleteUdharRecord,
  } = usePharmacy();
  const { notify } = useNotification();

  const [tab, setTab] = useState('pos'); // pos | history | udhar
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [activeInvoice, setActiveInvoice] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState('');

  // Udhar / Lend & Borrow state
  const [udharFilter, setUdharFilter] = useState('ALL'); // ALL | LEND | BORROW | PENDING | SETTLED
  const [isUdharModalOpen, setIsUdharModalOpen] = useState(false);
  const [udharForm, setUdharForm] = useState({
    partyName: '',
    partyPhone: '',
    type: 'LEND',
    totalAmount: '',
    dueDate: '',
    notes: '',
  });
  const [payingRecord, setPayingRecord] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payNotes, setPayNotes] = useState('');

  const searchableMedicines = useMemo(() => {
    const q = query.trim().toLowerCase();
    return medicines.filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        (m.barcode && m.barcode.includes(q))
    );
  }, [medicines, query]);

  const totals = useMemo(
    () => calculateGSTBreakdown(cart, Number(discountPercent) || 0),
    [cart, discountPercent]
  );

  const addToCart = useCallback((med) => {
    const days = getDaysUntilExpiry(med.expiryDate);
    if (days < 0) {
      notify({
        title: 'Expired Batch Blocked',
        message: `${med.name} (Batch ${med.batchNumber}) is expired and cannot be billed.`,
        type: 'error',
      });
      return false;
    }
    if (med.stock <= 0) {
      notify({
        title: 'Out of Stock',
        message: `${med.name} has 0 units available.`,
        type: 'warning',
      });
      return false;
    }

    setCart((prev) => {
      const existing = prev.find((c) => c.id === med.id);
      if (existing) {
        if (existing.qty >= med.stock) {
          notify({
            title: 'Max Stock Reached',
            message: `Only ${med.stock} strips available for ${med.name}.`,
            type: 'warning',
          });
          return prev;
        }
        return prev.map((c) => (c.id === med.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { ...med, qty: 1 }];
    });
    return true;
  }, [notify]);

  const handleStripBarcodeScan = useCallback((rawCode) => {
    const code = rawCode?.trim();
    if (!code) return;
    const matched = medicines.find(
      (m) =>
        (m.barcode && m.barcode === code) ||
        (m.batchNumber && m.batchNumber.toLowerCase() === code.toLowerCase())
    );
    if (!matched) {
      notify({
        title: 'Strip Not Found',
        message: `No medicine in inventory matches barcode "${code}".`,
        type: 'warning',
      });
      return;
    }
    const added = addToCart(matched);
    if (added) {
      notify({
        title: 'Strip Scanned (+1)',
        message: `Added 1 strip of ${matched.name} (${formatINR(matched.mrp)}).`,
        type: 'success',
      });
    }
  }, [medicines, addToCart, notify]);

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.id !== id) return c;
          const next = c.qty + delta;
          if (next > c.stock) {
            notify({ title: 'Stock Limit', message: `Only ${c.stock} units in stock.`, type: 'warning' });
            return c;
          }
          return { ...c, qty: next };
        })
        .filter((c) => c.qty > 0)
    );
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      notify({ title: 'Empty Cart', message: 'Add at least one medicine to generate a bill.', type: 'warning' });
      return;
    }
    if (paymentMode === 'Udhar' && !customerName.trim()) {
      notify({
        title: 'Patient Name Required',
        message: 'Enter Patient / Customer Name to record an Udhar (Credit) bill.',
        type: 'warning',
      });
      return;
    }

    try {
      const inv = await createInvoice({
        customerName,
        customerPhone,
        doctorName,
        paymentMode,
        discountPercent,
        cartItems: cart,
        totals,
      });

      setActiveInvoice(inv);
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setDoctorName('');
      setDiscountPercent(0);

      notify({
        title: 'Invoice Generated',
        message: `${inv.invoiceNumber} for ${formatINR(inv.netPayable)} saved to database & stock updated.`,
        type: 'success',
      });
    } catch (err) {
      notify({ title: 'Checkout Failed', message: err.message || 'Could not create invoice.', type: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex items-center justify-between rounded-2xl bg-white p-2 border border-slate-200/80 shadow-xs">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('pos')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              tab === 'pos'
                ? 'bg-[#0b1739] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ReceiptIndianRupee className="h-4 w-4" />
            POS Billing Counter
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              tab === 'history'
                ? 'bg-[#0b1739] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <History className="h-4 w-4" />
            Invoice History ({invoices.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('udhar')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              tab === 'udhar'
                ? 'bg-[#0b1739] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <HandCoins className="h-4 w-4" />
            Udhar / Lend &amp; Borrow ({udharRecords.filter((u) => u.status !== 'SETTLED').length})
          </button>
        </div>

        <Badge variant="info">GSTIN: 29AABCM9921F1Z3</Badge>
      </div>

      {tab === 'pos' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Medicine Picker */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && query.trim()) {
                      e.preventDefault();
                      handleStripBarcodeScan(query.trim());
                      setQuery('');
                    }
                  }}
                  placeholder="Search medicine name, generic salt, or scan strip barcode + Enter..."
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm shadow-xs focus:border-blue-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setScannerError('');
                  setScannerOpen((prev) => !prev);
                }}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold shadow-xs transition-all shrink-0 ${
                  scannerOpen
                    ? 'bg-rose-600 text-white hover:bg-rose-700'
                    : 'bg-[#0b1739] text-white hover:bg-[#1a326d]'
                }`}
              >
                {scannerOpen ? (
                  <>
                    <VideoOff className="h-4 w-4" /> Stop Camera
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4" /> Scan Strip
                  </>
                )}
              </button>
            </div>

            {scannerOpen && (
              <div className="rounded-2xl bg-white p-3 border border-slate-200/80 shadow-xs space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0b1739]">Live POS Strip Scanner (ZXing)</span>
                  <span className="text-slate-500">Each scan adds +1 strip to cart</span>
                </div>
                <div className="relative h-48 w-full overflow-hidden rounded-xl bg-[#060e24] border border-slate-800">
                  <ZxingBarcodeScanner
                    active={scannerOpen}
                    cooldownMs={1500}
                    onBarcodeDetected={handleStripBarcodeScan}
                    onError={(msg) => setScannerError(msg)}
                  />
                  <div className="pointer-events-none absolute inset-4 border-2 border-cyan-400/40 rounded-lg">
                    <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-scan-line" />
                  </div>
                </div>
                {scannerError && (
                  <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                    {scannerError}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-h-[65vh] overflow-y-auto pr-1">
              {searchableMedicines.map((med) => {
                const expired = getDaysUntilExpiry(med.expiryDate) < 0;
                const disabled = expired || med.stock <= 0;
                return (
                  <button
                    key={med.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => addToCart(med)}
                    className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                      disabled
                        ? 'border-slate-200 bg-slate-100/80 opacity-60 cursor-not-allowed'
                        : 'border-slate-200/80 bg-white hover:border-blue-400 hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0b1739] truncate">{med.name}</p>
                        <p className="text-xs text-slate-500 truncate">{med.genericName}</p>
                      </div>
                      <span className="text-sm font-extrabold text-blue-700 shrink-0">
                        {formatINR(med.mrp)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">
                        Batch <span className="font-mono font-semibold">{med.batchNumber}</span> • Exp{' '}
                        {formatDate(med.expiryDate)}
                      </span>
                      <Badge variant={expired ? 'danger' : med.stock <= med.reorderLevel ? 'amber' : 'success'}>
                        {expired ? 'Expired' : `${med.stock} left`}
                      </Badge>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Billing Cart */}
          <form
            onSubmit={handleCheckout}
            className="lg:col-span-5 rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-4"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-[#0b1739] flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-blue-600" />
                  Current Bill ({cart.reduce((s, c) => s + c.qty, 0)} items)
                </h3>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Clear Cart
                  </button>
                )}
              </div>

              {/* Customer Inputs */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Patient Name (optional)"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Mobile (+91 ...)"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  placeholder="Prescribing Doctor (e.g. Dr. Rao)"
                  className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Cart Items */}
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 border-y border-slate-100">
                {cart.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-400">
                    Click any medicine on the left to add it to the bill
                  </p>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between py-2.5 gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#0b1739] truncate">{item.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {formatINR(item.mrp)} × {item.qty} ={' '}
                          <span className="font-semibold text-slate-700">
                            {formatINR(item.mrp * item.qty)}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, -1)}
                          className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, 1)}
                          className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, -item.qty)}
                          className="rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Discount & Payment Mode */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Discount (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold focus:border-blue-500 focus:outline-none"
                  >
                    <option value="UPI">UPI / GPay / PhonePe</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Debit / Credit Card</option>
                    <option value="Udhar">Udhar (Credit / Pay Later)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Totals & Checkout */}
            <div className="space-y-3 pt-2">
              <div className="rounded-xl bg-slate-50 p-3.5 space-y-1.5 text-xs border border-slate-200/70">
                <div className="flex justify-between text-slate-600">
                  <span>Gross Total</span>
                  <span>{formatINR(totals.grossTotal)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({discountPercent || 0}%)</span>
                  <span>-{formatINR(totals.discountAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Included GST (CGST + SGST)</span>
                  <span>{formatINR(totals.totalGst)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-[#0b1739]">
                  <span>Net Payable</span>
                  <span>{formatINR(totals.netPayable)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1739] py-3 text-sm font-bold text-white shadow-md hover:bg-[#1a326d] transition-colors"
              >
                <CreditCard className="h-4 w-4 text-cyan-300" />
                Complete Sale & Generate Invoice
              </button>
            </div>
          </form>
        </div>
      ) : tab === 'history' ? (
        /* Invoice History */
        <div className="overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Invoice No.</th>
                  <th className="px-4 py-3 font-semibold">Date & Time</th>
                  <th className="px-4 py-3 font-semibold">Patient</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Mode</th>
                  <th className="px-4 py-3 font-semibold text-right">Net Payable</th>
                  <th className="px-4 py-3 font-semibold text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-[#0b1739]">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDateTime(inv.date)}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0b1739]">{inv.customerName}</p>
                      <p className="text-[11px] text-slate-400">{inv.doctorName}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {inv.items.length} line item(s)
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="navy">{inv.paymentMode}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#0b1739]">
                      {formatINR(inv.netPayable)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setActiveInvoice(inv)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-[#0b1739] hover:bg-slate-100"
                      >
                        <Printer className="h-3.5 w-3.5" /> View / Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Udhar / Lend & Borrow Ledger */
        (() => {
          const totalLentPending = udharRecords
            .filter((r) => r.type === 'LEND' && r.status !== 'SETTLED')
            .reduce((sum, r) => sum + Number(r.remainingAmount || 0), 0);
          const totalBorrowedPending = udharRecords
            .filter((r) => r.type === 'BORROW' && r.status !== 'SETTLED')
            .reduce((sum, r) => sum + Number(r.remainingAmount || 0), 0);
          const pendingCount = udharRecords.filter((r) => r.status !== 'SETTLED').length;
          const settledCount = udharRecords.filter((r) => r.status === 'SETTLED').length;

          const filteredUdhar = udharRecords.filter((r) => {
            if (udharFilter === 'LEND') return r.type === 'LEND';
            if (udharFilter === 'BORROW') return r.type === 'BORROW';
            if (udharFilter === 'PENDING') return r.status !== 'SETTLED';
            if (udharFilter === 'SETTLED') return r.status === 'SETTLED';
            return true;
          });

          return (
            <div className="space-y-5">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
                  <p className="text-xs font-semibold text-slate-500">To Receive (Lend / Udhar Given)</p>
                  <p className="mt-1 text-xl font-extrabold text-emerald-700">
                    {formatINR(totalLentPending)}
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
                  <p className="text-xs font-semibold text-slate-500">To Pay (Borrow / Udhar Taken)</p>
                  <p className="mt-1 text-xl font-extrabold text-rose-600">
                    {formatINR(totalBorrowedPending)}
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
                  <p className="text-xs font-semibold text-slate-500">Pending Accounts</p>
                  <p className="mt-1 text-xl font-extrabold text-[#0b1739]">{pendingCount}</p>
                </div>
                <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
                  <p className="text-xs font-semibold text-slate-500">Settled Accounts</p>
                  <p className="mt-1 text-xl font-extrabold text-blue-700">{settledCount}</p>
                </div>
              </div>

              {/* Filter & Add Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-3 border border-slate-200/80 shadow-xs">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'ALL', label: 'All' },
                    { id: 'LEND', label: 'Lend (Receivable)' },
                    { id: 'BORROW', label: 'Borrow (Payable)' },
                    { id: 'PENDING', label: 'Pending' },
                    { id: 'SETTLED', label: 'Settled' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setUdharFilter(f.id)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        udharFilter === f.id
                          ? 'bg-[#0b1739] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setUdharForm({
                      partyName: '',
                      partyPhone: '',
                      type: 'LEND',
                      totalAmount: '',
                      dueDate: '',
                      notes: '',
                    });
                    setIsUdharModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1739] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a326d]"
                >
                  <Plus className="h-4 w-4" />
                  New Lend / Borrow
                </button>
              </div>

              {/* Ledger Table */}
              <div className="overflow-hidden rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Party / Customer</th>
                        <th className="px-4 py-3 font-semibold">Type</th>
                        <th className="px-4 py-3 font-semibold">Invoice / Notes</th>
                        <th className="px-4 py-3 font-semibold">Due Date</th>
                        <th className="px-4 py-3 font-semibold text-right">Total</th>
                        <th className="px-4 py-3 font-semibold text-right">Paid</th>
                        <th className="px-4 py-3 font-semibold text-right">Balance</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUdhar.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="px-4 py-10 text-center text-xs text-slate-400">
                            No Udhar / Lend &amp; Borrow records found.
                          </td>
                        </tr>
                      ) : (
                        filteredUdhar.map((rec) => (
                          <tr key={rec.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#0b1739]">{rec.partyName}</p>
                              <p className="text-[11px] text-slate-400">{rec.partyPhone || '—'}</p>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  rec.type === 'LEND'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                                }`}
                              >
                                {rec.type === 'LEND' ? (
                                  <ArrowUpRight className="h-3 w-3" />
                                ) : (
                                  <ArrowDownLeft className="h-3 w-3" />
                                )}
                                {rec.type === 'LEND' ? 'LEND (Give)' : 'BORROW (Take)'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              {rec.invoiceNumber && (
                                <span className="font-mono font-semibold text-blue-700 mr-1.5">
                                  {rec.invoiceNumber}
                                </span>
                              )}
                              {rec.notes || '—'}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              {rec.dueDate ? formatDate(rec.dueDate) : '—'}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-slate-700">
                              {formatINR(rec.totalAmount)}
                            </td>
                            <td className="px-4 py-3 text-right text-emerald-700 font-semibold">
                              {formatINR(rec.paidAmount)}
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-[#0b1739]">
                              {formatINR(rec.remainingAmount)}
                            </td>
                            <td className="px-4 py-3">
                              <Badge
                                variant={
                                  rec.status === 'SETTLED'
                                    ? 'success'
                                    : rec.status === 'PARTIAL'
                                    ? 'amber'
                                    : 'danger'
                                }
                              >
                                {rec.status}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-right space-x-1.5">
                              {rec.status !== 'SETTLED' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPayingRecord(rec);
                                    setPayAmount(String(rec.remainingAmount));
                                    setPayNotes('');
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                  Record Pay
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await deleteUdharRecord(rec.id);
                                    notify({
                                      title: 'Record Deleted',
                                      message: `Removed Udhar entry for ${rec.partyName}.`,
                                      type: 'warning',
                                    });
                                  } catch (err) {
                                    notify({
                                      title: 'Delete Failed',
                                      message: err.message || 'Only Admin can delete Udhar records.',
                                      type: 'error',
                                    });
                                  }
                                }}
                                className="inline-flex items-center rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                                title="Delete record"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          );
        })()
      )}

      {/* New Lend / Borrow Modal */}
      <Modal
        isOpen={isUdharModalOpen}
        onClose={() => setIsUdharModalOpen(false)}
        title="New Udhar (Lend / Borrow) Entry"
        subtitle="Saved directly to MySQL udhar_records table"
        maxWidth="max-w-md"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await addUdharRecord({
                ...udharForm,
                totalAmount: Number(udharForm.totalAmount),
              });
              notify({
                title: 'Udhar Recorded',
                message: `${udharForm.type === 'LEND' ? 'Lent' : 'Borrowed'} ${formatINR(udharForm.totalAmount)} (${udharForm.partyName}) saved to database.`,
                type: 'success',
              });
              setIsUdharModalOpen(false);
            } catch (err) {
              notify({
                title: 'Save Failed',
                message: err.message || 'Could not save Udhar record.',
                type: 'error',
              });
            }
          }}
          className="space-y-3.5"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Type *</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setUdharForm({ ...udharForm, type: 'LEND' })}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  udharForm.type === 'LEND'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                LEND (Udhar Given)
              </button>
              <button
                type="button"
                onClick={() => setUdharForm({ ...udharForm, type: 'BORROW' })}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  udharForm.type === 'BORROW'
                    ? 'border-rose-500 bg-rose-50 text-rose-800'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                BORROW (Udhar Taken)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Customer / Pharmacy Name *
            </label>
            <input
              required
              type="text"
              value={udharForm.partyName}
              onChange={(e) => setUdharForm({ ...udharForm, partyName: e.target.value })}
              placeholder="e.g. Ramesh Kumar or City Medicos"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="tel"
                value={udharForm.partyPhone}
                onChange={(e) => setUdharForm({ ...udharForm, partyPhone: e.target.value })}
                placeholder="+91 ..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹) *</label>
              <input
                required
                type="number"
                step="0.01"
                min="1"
                value={udharForm.totalAmount}
                onChange={(e) => setUdharForm({ ...udharForm, totalAmount: e.target.value })}
                placeholder="e.g. 500"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
            <input
              type="date"
              value={udharForm.dueDate}
              onChange={(e) => setUdharForm({ ...udharForm, dueDate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <input
              type="text"
              value={udharForm.notes}
              onChange={(e) => setUdharForm({ ...udharForm, notes: e.target.value })}
              placeholder="Reason / medicine details"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#0b1739] py-2.5 text-sm font-bold text-white hover:bg-[#1a326d]"
          >
            Save Udhar Entry
          </button>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        isOpen={Boolean(payingRecord)}
        onClose={() => setPayingRecord(null)}
        title="Record Udhar Payment"
        subtitle={payingRecord ? `${payingRecord.partyName} — Balance: ${formatINR(payingRecord.remainingAmount)}` : ''}
        maxWidth="max-w-sm"
      >
        {payingRecord && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await payUdharRecord(payingRecord.id, Number(payAmount), payNotes);
                notify({
                  title: 'Payment Recorded',
                  message: `Updated ${payingRecord.partyName} with payment of ${formatINR(payAmount)}.`,
                  type: 'success',
                });
                setPayingRecord(null);
              } catch (err) {
                notify({
                  title: 'Payment Failed',
                  message: err.message || 'Could not record payment.',
                  type: 'error',
                });
              }
            }}
            className="space-y-3.5"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Amount (₹) *
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0.01"
                max={payingRecord.remainingAmount}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
              <input
                type="text"
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder="Cash / UPI settlement note"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
            >
              Confirm Payment
            </button>
          </form>
        )}
      </Modal>

      {/* Printable GST Tax Invoice Modal */}
      <Modal
        isOpen={Boolean(activeInvoice)}
        onClose={() => setActiveInvoice(null)}
        title="GST Tax Invoice"
        subtitle={activeInvoice?.invoiceNumber}
        maxWidth="max-w-xl"
      >
        {activeInvoice && (
          <div className="space-y-4">
            <div id="printable-invoice" className="rounded-xl border border-slate-200 p-5 bg-white text-xs space-y-4">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <h4 className="text-base font-extrabold text-[#0b1739]">MediPOS AI Pharmacy</h4>
                  <p className="text-slate-500">MG Road, Indiranagar, Bengaluru — 560038</p>
                  <p className="text-slate-500">DL No: KA-BLR-20B-99412 | GSTIN: 29AABCM9921F1Z3</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-sm text-[#0b1739]">
                    {activeInvoice.invoiceNumber}
                  </p>
                  <p className="text-slate-500">{formatDateTime(activeInvoice.date)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg">
                <div>
                  <span className="text-slate-400">Patient:</span>{' '}
                  <span className="font-semibold text-[#0b1739]">{activeInvoice.customerName}</span>
                </div>
                <div>
                  <span className="text-slate-400">Doctor:</span>{' '}
                  <span className="font-semibold text-[#0b1739]">{activeInvoice.doctorName}</span>
                </div>
                <div>
                  <span className="text-slate-400">Phone:</span>{' '}
                  <span className="font-semibold text-[#0b1739]">{activeInvoice.customerPhone}</span>
                </div>
                <div>
                  <span className="text-slate-400">Payment:</span>{' '}
                  <span className="font-semibold text-[#0b1739]">{activeInvoice.paymentMode}</span>
                </div>
              </div>

              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                    <th className="py-1.5">Item</th>
                    <th className="py-1.5">Batch</th>
                    <th className="py-1.5 text-right">Qty</th>
                    <th className="py-1.5 text-right">MRP</th>
                    <th className="py-1.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeInvoice.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-medium text-[#0b1739]">{it.name}</td>
                      <td className="py-2 font-mono text-slate-500">{it.batchNumber}</td>
                      <td className="py-2 text-right">{it.qty}</td>
                      <td className="py-2 text-right">{formatINR(it.mrp)}</td>
                      <td className="py-2 text-right font-semibold">{formatINR(it.mrp * it.qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-slate-200 pt-3 space-y-1 text-right">
                <p className="text-slate-500">
                  Gross: {formatINR(activeInvoice.grossTotal)} | Discount:{' '}
                  -{formatINR(activeInvoice.discountAmount)}
                </p>
                <p className="text-slate-500">
                  CGST + SGST Included: {formatINR(activeInvoice.totalGst)}
                </p>
                <p className="text-base font-extrabold text-[#0b1739]">
                  Net Paid: {formatINR(activeInvoice.netPayable)}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1739] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a326d]"
              >
                <Printer className="h-4 w-4" /> Print Tax Invoice
              </button>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

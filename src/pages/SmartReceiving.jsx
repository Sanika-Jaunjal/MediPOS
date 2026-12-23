import { BrowserMultiFormatReader } from '@zxing/browser';
import {
  Barcode,
  Camera,
  CheckCircle2,
  FileText,
  ImagePlus,
  Package,
  RefreshCw,
  ScanLine,
  Sparkles,
  Video,
  VideoOff,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Badge from '../components/common/Badge';
import ZxingBarcodeScanner from '../components/common/ZxingBarcodeScanner';
import { useNotification } from '../context/NotificationContext';
import { usePharmacy } from '../context/PharmacyContext';
import { formatINR } from '../utils/formatters';
import { parseMedicineOcrText, runTesseractOcr } from '../utils/ocrParser';

export default function SmartReceiving() {
  const { medicines, suppliers, receiveStockFromScan } = usePharmacy();
  const { notify } = useNotification();

  const [mode, setMode] = useState('camera'); // camera | barcode | ocr_text
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [uploadedPreview, setUploadedPreview] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);

  const [barcodeInput, setBarcodeInput] = useState('');
  const [rawOcrInput, setRawOcrInput] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [recentReceived, setRecentReceived] = useState([]);

  const [boxes, setBoxes] = useState(1);
  const [stripsPerBox, setStripsPerBox] = useState(10);

  const [form, setForm] = useState({
    medicineName: '',
    genericName: '',
    manufacturer: '',
    batchNumber: '',
    expiryDate: '',
    mrp: '',
    purchasePrice: '',
    packSize: '10 Tablets / Strip',
    barcode: '',
    hsnCode: '30049099',
    gstRate: 12,
    supplierId: suppliers[0]?.id || '',
    category: 'General',
    schedule: 'Schedule H',
  });

  const totalStrips = useMemo(() => {
    const b = Math.max(0, Number(boxes) || 0);
    const s = Math.max(0, Number(stripsPerBox) || 0);
    return b * s;
  }, [boxes, stripsPerBox]);

  const scannerRef = useRef(null);

  useEffect(() => {
    if (!form.supplierId && suppliers[0]?.id) {
      setForm((prev) => ({ ...prev, supplierId: suppliers[0].id }));
    }
  }, [suppliers, form.supplierId]);

  const stopCamera = useCallback(() => {
    setCameraActive(false);
  }, []);

  const startCamera = () => {
    setCameraError('');
    setUploadedPreview(null);
    setCameraActive(true);
  };

  const applyMatchedMedicine = useCallback(
    (matchMed, sourceLabel = 'Barcode') => {
      setForm((prev) => ({
        ...prev,
        medicineName: matchMed.name,
        genericName: matchMed.genericName || '',
        manufacturer: matchMed.manufacturer || '',
        batchNumber: matchMed.batchNumber || prev.batchNumber,
        expiryDate: matchMed.expiryDate || prev.expiryDate,
        mrp: matchMed.mrp ?? prev.mrp,
        purchasePrice: matchMed.purchasePrice ?? prev.purchasePrice,
        packSize: matchMed.packSize || prev.packSize,
        hsnCode: matchMed.hsnCode || '30049099',
        gstRate: matchMed.gstRate ?? 12,
        barcode: matchMed.barcode || prev.barcode,
        supplierId: matchMed.supplierId || prev.supplierId || suppliers[0]?.id || '',
        category: matchMed.category || 'General',
        schedule: matchMed.schedule || 'Schedule H',
      }));
      setConfidence(100);
      notify({
        title: `${sourceLabel} Matched`,
        message: `Loaded existing SKU from database: ${matchMed.name}`,
        type: 'success',
      });
    },
    [notify, suppliers]
  );

  const handleBarcodeLookup = useCallback(
    (codeToSearch) => {
      const code = (codeToSearch ?? barcodeInput).trim();
      if (!code) return;
      setBarcodeInput(code);

      const matchMed = medicines.find((m) => m.barcode && m.barcode === code);
      if (matchMed) {
        applyMatchedMedicine(matchMed, 'ZXing Barcode');
        return;
      }

      setForm((prev) => ({ ...prev, barcode: code }));
      notify({
        title: 'New Barcode Scanned',
        message: `Barcode ${code} captured. Run OCR or fill box details to register SKU.`,
        type: 'info',
      });
    },
    [barcodeInput, medicines, applyMatchedMedicine, notify]
  );

  const runRealOcrOnSource = async (imageSource) => {
    setIsScanning(true);
    setOcrProgress(0);
    try {
      const { rawText, confidence: ocrConf, extracted } = await runTesseractOcr(
        imageSource,
        (pct) => setOcrProgress(pct)
      );

      setRawOcrInput(rawText);
      setConfidence(ocrConf);

      if (extracted.stripsPerBox) {
        setStripsPerBox(extracted.stripsPerBox);
      }

      setForm((prev) => ({
        ...prev,
        medicineName: extracted.medicineName || prev.medicineName,
        genericName: extracted.genericName || prev.genericName,
        manufacturer: extracted.manufacturer || prev.manufacturer,
        batchNumber: extracted.batchNumber || prev.batchNumber,
        expiryDate: extracted.expiryDate || prev.expiryDate,
        mrp: extracted.mrp || prev.mrp,
        purchasePrice: extracted.purchasePrice || prev.purchasePrice,
        packSize: extracted.packSize || prev.packSize,
      }));

      notify({
        title: 'Tesseract OCR Complete',
        message: rawText
          ? `Extracted fields with ${ocrConf}% confidence. Review before saving.`
          : 'No readable text detected. Try clearer lighting or enter details manually.',
        type: rawText ? 'success' : 'warning',
      });
    } catch (err) {
      notify({
        title: 'OCR Failed',
        message: err.message || 'Could not process image with Tesseract.js.',
        type: 'error',
      });
    } finally {
      setIsScanning(false);
      setOcrProgress(0);
    }
  };

  const handleCaptureAndOcr = async () => {
    const canvas = scannerRef.current?.captureFrame();
    if (!canvas) {
      notify({
        title: 'Camera Not Ready',
        message: 'Wait for the webcam video stream to initialize before capturing.',
        type: 'warning',
      });
      return;
    }
    await runRealOcrOnSource(canvas);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    const url = URL.createObjectURL(file);
    setUploadedPreview(url);

    // Attempt ZXing barcode decode from uploaded image as well
    try {
      const reader = new BrowserMultiFormatReader();
      const result = await reader.decodeFromImageUrl(url);
      const code = result?.getText()?.trim();
      if (code) {
        handleBarcodeLookup(code);
      }
    } catch {
      // No barcode in image — proceed with Tesseract.js OCR
    }

    await runRealOcrOnSource(file);
  };

  const handleParseRawText = () => {
    if (!rawOcrInput.trim()) {
      notify({ title: 'Empty Text', message: 'Paste or scan OCR text first.', type: 'warning' });
      return;
    }
    const parsed = parseMedicineOcrText(rawOcrInput);
    if (parsed.stripsPerBox) {
      setStripsPerBox(parsed.stripsPerBox);
    }
    setForm((prev) => ({
      ...prev,
      medicineName: parsed.medicineName || prev.medicineName,
      genericName: parsed.genericName || prev.genericName,
      manufacturer: parsed.manufacturer || prev.manufacturer,
      batchNumber: parsed.batchNumber || prev.batchNumber,
      expiryDate: parsed.expiryDate || prev.expiryDate,
      mrp: parsed.mrp || prev.mrp,
      purchasePrice: parsed.purchasePrice || prev.purchasePrice,
      packSize: parsed.packSize || prev.packSize,
    }));
    setConfidence(90);
    notify({
      title: 'OCR Text Parsed',
      message: `Extracted ${parsed.medicineName || 'fields'} (Batch ${parsed.batchNumber || 'N/A'}).`,
      type: 'info',
    });
  };

  const handleConfirmReceive = async (e) => {
    e.preventDefault();
    if (totalStrips <= 0) {
      notify({
        title: 'Invalid Quantity',
        message: 'Boxes and Strips per Box must both be at least 1.',
        type: 'error',
      });
      return;
    }

    try {
      const res = await receiveStockFromScan({
        ...form,
        quantity: totalStrips,
        source: mode === 'barcode' ? 'Barcode' : 'Camera/OCR',
      });

      setRecentReceived((prev) => [
        {
          id: Date.now(),
          name: form.medicineName,
          batch: form.batchNumber,
          boxes,
          stripsPerBox,
          qty: totalStrips,
          mrp: form.mrp,
          action: res.action,
          time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        },
        ...prev.slice(0, 4),
      ]);

      notify({
        title: res.action === 'CREATED' ? 'New SKU Added & Stocked' : 'Inventory Stock Updated',
        message: `Added ${boxes} box(es) × ${stripsPerBox} = +${totalStrips} strips of ${form.medicineName} (Batch ${form.batchNumber}) to MySQL.`,
        type: 'success',
      });
    } catch (err) {
      notify({
        title: 'Receiving Failed',
        message: err.message || 'Could not save received stock.',
        type: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher Header */}
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('camera')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              mode === 'camera'
                ? 'bg-[#0b1739] text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Camera className="h-4 w-4" />
            Camera &amp; Webcam OCR
          </button>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode('barcode');
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              mode === 'barcode'
                ? 'bg-[#0b1739] text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Barcode className="h-4 w-4" />
            Barcode Scanner
          </button>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode('ocr_text');
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              mode === 'ocr_text'
                ? 'bg-[#0b1739] text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <FileText className="h-4 w-4" />
            Raw Strip / Invoice OCR
          </button>
        </div>

        <Badge variant="info" dot>
          ZXing + Tesseract.js Engine Ready
        </Badge>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Scanner / Camera / Barcode Input */}
        <div className="lg:col-span-6 space-y-4">
          {mode === 'camera' && (
            <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#0b1739]">Live Box &amp; Strip Scanner</h3>
                  <p className="text-xs text-slate-500">
                    Scan box barcode automatically with ZXing or capture printed details with Tesseract OCR
                  </p>
                </div>
                <div className="flex gap-2">
                  {!cameraActive ? (
                    <button
                      type="button"
                      onClick={startCamera}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <Video className="h-3.5 w-3.5" /> Start Webcam
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      <VideoOff className="h-3.5 w-3.5" /> Stop
                    </button>
                  )}
                </div>
              </div>

              {/* Camera Viewport */}
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#060e24] border border-slate-800 flex items-center justify-center">
                {cameraActive ? (
                  <ZxingBarcodeScanner
                    ref={scannerRef}
                    active={cameraActive}
                    onBarcodeDetected={handleBarcodeLookup}
                    onError={(msg) => setCameraError(msg)}
                  />
                ) : uploadedPreview ? (
                  <img
                    src={uploadedPreview}
                    alt="Uploaded medicine box preview"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="text-center px-6">
                    <ScanLine className="mx-auto h-10 w-10 text-cyan-400 mb-2 opacity-80" />
                    <p className="text-sm font-semibold text-white">ZXing + OCR Optical Reticle</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Start webcam to scan barcodes live, or upload a medicine box photo for OCR
                    </p>
                  </div>
                )}

                {/* Scanner Corner Brackets & Animated Laser */}
                <div className="pointer-events-none absolute inset-6 border-2 border-cyan-400/40 rounded-xl">
                  <div className="absolute -top-0.5 -left-0.5 h-5 w-5 border-t-3 border-l-3 border-cyan-400 rounded-tl-lg" />
                  <div className="absolute -top-0.5 -right-0.5 h-5 w-5 border-t-3 border-r-3 border-cyan-400 rounded-tr-lg" />
                  <div className="absolute -bottom-0.5 -left-0.5 h-5 w-5 border-b-3 border-l-3 border-cyan-400 rounded-bl-lg" />
                  <div className="absolute -bottom-0.5 -right-0.5 h-5 w-5 border-b-3 border-r-3 border-cyan-400 rounded-br-lg" />
                  {(cameraActive || isScanning) && (
                    <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_12px_#22d3ee] animate-scan-line" />
                  )}
                </div>
              </div>

              {cameraError && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800">
                  {cameraError}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <ImagePlus className="h-4 w-4 text-blue-600" />
                  Upload Box / Strip Photo
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>

                {cameraActive && (
                  <button
                    type="button"
                    disabled={isScanning}
                    onClick={handleCaptureAndOcr}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    {isScanning ? `Reading OCR (${ocrProgress}%)` : 'Capture & Run OCR'}
                  </button>
                )}
              </div>
            </div>
          )}

          {mode === 'barcode' && (
            <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#0b1739]">EAN-13 / GS1 Barcode Scanner</h3>
                <p className="text-xs text-slate-500">
                  Scan with a USB/Bluetooth handheld scanner or enter barcode from the medicine box
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleBarcodeLookup()}
                  placeholder="Scan or type barcode (e.g. 8901234500101)"
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleBarcodeLookup()}
                  className="rounded-xl bg-[#0b1739] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1a326d]"
                >
                  Lookup
                </button>
              </div>

              {medicines.filter((m) => m.barcode).length > 0 && (
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-200/70">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                    Registered Database SKUs (Click to Select)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {medicines
                      .filter((m) => m.barcode)
                      .map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleBarcodeLookup(m.barcode)}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-left hover:border-blue-400 hover:bg-blue-50/40 transition-colors"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-xs font-semibold text-[#0b1739] truncate">{m.name}</p>
                            <p className="font-mono text-[11px] text-slate-500">{m.barcode}</p>
                          </div>
                          <Barcode className="h-4 w-4 text-blue-600 shrink-0" />
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === 'ocr_text' && (
            <div className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-4">
              <div>
                <h3 className="text-base font-bold text-[#0b1739]">Raw OCR Text &amp; Invoice Parser</h3>
                <p className="text-xs text-slate-500">
                  Paste or edit raw text from a medicine box/strip to extract Batch, Expiry, MRP &amp; Pack Size
                </p>
              </div>
              <textarea
                rows={7}
                value={rawOcrInput}
                onChange={(e) => setRawOcrInput(e.target.value)}
                placeholder="Paste OCR text from medicine box (Name, B.No, EXP MM/YYYY, MRP Rs., Pack Size)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleParseRawText}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0b1739] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1a326d]"
              >
                <RefreshCw className={`h-4 w-4 ${isScanning ? 'animate-spin' : ''}`} />
                Parse Extracted Fields
              </button>
            </div>
          )}

          {/* Recently Received Mini Feed */}
          {recentReceived.length > 0 && (
            <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-bold text-[#0b1739] mb-2">Session Receiving Log</p>
              <div className="space-y-2">
                {recentReceived.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-[#0b1739]">{item.name}</span>
                      <span className="text-slate-500 ml-2">
                        Batch {item.batch} ({item.boxes}×{item.stripsPerBox})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="success">+{item.qty} strips</Badge>
                      <span className="text-[11px] text-slate-400">{item.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Verified Stock Entry Form */}
        <div className="lg:col-span-6">
          <form
            onSubmit={handleConfirmReceive}
            className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0b1739] flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                  Verified Box &amp; Strip Entry
                </h3>
                <p className="text-xs text-slate-500">Review scanned fields and box-to-strip conversion</p>
              </div>
              <Badge variant={confidence > 0 ? 'success' : 'info'} dot>
                {confidence > 0 ? `${confidence}% Match` : 'Ready'}
              </Badge>
            </div>

            {isScanning ? (
              <div className="py-16 text-center space-y-3">
                <RefreshCw className="mx-auto h-8 w-8 text-blue-600 animate-spin" />
                <p className="text-sm font-semibold text-[#0b1739]">
                  Running Tesseract OCR &amp; Batch Extraction... {ocrProgress > 0 ? `${ocrProgress}%` : ''}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Medicine Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.medicineName}
                    onChange={(e) => setForm({ ...form, medicineName: e.target.value })}
                    placeholder="e.g. Dolo 650mg Tablet"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Generic Composition
                  </label>
                  <input
                    type="text"
                    value={form.genericName}
                    onChange={(e) => setForm({ ...form, genericName: e.target.value })}
                    placeholder="e.g. Paracetamol 650mg"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Barcode (EAN-13 / Strip)
                  </label>
                  <input
                    type="text"
                    value={form.barcode}
                    onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                    placeholder="Scanned barcode"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Batch Number *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.batchNumber}
                    onChange={(e) => setForm({ ...form, batchNumber: e.target.value.toUpperCase() })}
                    placeholder="e.g. DL26B094"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expiry Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={form.expiryDate}
                    onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    MRP per Strip (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={form.mrp}
                    onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                    placeholder="e.g. 33.75"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pack Size
                  </label>
                  <input
                    type="text"
                    value={form.packSize}
                    onChange={(e) => setForm({ ...form, packSize: e.target.value })}
                    placeholder="e.g. 15 Tablets / Strip"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Box-to-Strip Conversion */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Number of Boxes *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={boxes}
                    onChange={(e) => setBoxes(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-[#0b1739] focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Strips per Box *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={stripsPerBox}
                    onChange={(e) => setStripsPerBox(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-[#0b1739] focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2 rounded-xl bg-blue-50/70 border border-blue-200/80 px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-blue-900">
                    <Package className="h-4 w-4 text-blue-600" />
                    Box Conversion: {boxes} boxes × {stripsPerBox} strips/box
                  </span>
                  <span className="text-sm font-extrabold text-blue-700">
                    = {totalStrips} Strips
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Purchase Cost / Strip (₹)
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Supplier</label>
                  <select
                    value={form.supplierId}
                    onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 rounded-xl bg-slate-50 p-3 border border-slate-200/70 flex items-center justify-between text-xs">
                  <span className="text-slate-600">Total Purchase Value ({totalStrips} strips)</span>
                  <span className="text-sm font-bold text-[#0b1739]">
                    {formatINR((Number(form.purchasePrice) || 0) * totalStrips)}
                  </span>
                </div>

                <div className="sm:col-span-2 pt-2">
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1739] px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-[#1a326d] transition-colors"
                  >
                    <CheckCircle2 className="h-4 w-4 text-cyan-300" />
                    Confirm &amp; Add {totalStrips} Strips to Inventory
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

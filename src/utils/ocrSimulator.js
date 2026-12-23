/**
 * Simulated OCR & Barcode Extraction Engine for Smart Stock Receiving.
 * Designed to be swapped with a Spring Boot / Python Tesseract or Google Vision API later.
 */

export const SAMPLE_OCR_PRESETS = [
  {
    id: 'ocr-dolo',
    label: 'Dolo 650 Strip (Micro Labs)',
    barcode: '8901234500101',
    rawOcrText: `MICRO LABS LIMITED\nDOLO-650 TABLETS IP\nParacetamol 650mg\nB.No: DL26B094\nMFG: 08/2026  EXP: 07/2028\nM.R.P. Rs. 33.75 / 15 TABS\nINCL. OF ALL TAXES`,
    confidence: 97.4,
    extracted: {
      medicineName: 'Dolo 650mg Tablet',
      genericName: 'Paracetamol 650mg',
      batchNumber: 'DL26B094',
      expiryDate: '2028-07-31',
      mrp: 33.75,
      purchasePrice: 24.5,
      quantity: 45,
      manufacturer: 'Micro Labs Ltd',
      hsnCode: '30049099',
      gstRate: 12,
    },
  },
  {
    id: 'ocr-augmentin',
    label: 'Augmentin 625 Duo (GSK)',
    barcode: '8901234500102',
    rawOcrText: `GlaxoSmithKline Pharmaceuticals\nAUGMENTIN 625 DUO\nAmoxycillin 500mg + Clavulanic Acid 125mg\nBatch: AG26K18  EXP: 11/2027\nM.R.P. Rs. 204.50 PER 10 TABS\nSCHEDULE H PRESCRIPTION DRUG`,
    confidence: 95.8,
    extracted: {
      medicineName: 'Augmentin 625 Duo Tablet',
      genericName: 'Amoxycillin 500mg + Clavulanic Acid 125mg',
      batchNumber: 'AG26K18',
      expiryDate: '2027-11-30',
      mrp: 204.5,
      purchasePrice: 158.0,
      quantity: 30,
      manufacturer: 'GSK India',
      hsnCode: '30041020',
      gstRate: 12,
    },
  },
  {
    id: 'ocr-pand',
    label: 'Pan-D Capsule (Alkem)',
    barcode: '8901234500103',
    rawOcrText: `ALKEM LABORATORIES LTD.\nPAN-D CAPSULES PR\nPantoprazole 40mg + Domperidone 30mg\nB.No: PD26M42\nMFG: 09/2026  EXP: 08/2028\nM.R.P. Rs. 199.00 / 15 CAPS`,
    confidence: 96.2,
    extracted: {
      medicineName: 'Pan-D Capsule PR',
      genericName: 'Pantoprazole 40mg + Domperidone 30mg',
      batchNumber: 'PD26M42',
      expiryDate: '2028-08-31',
      mrp: 199.0,
      purchasePrice: 146.0,
      quantity: 50,
      manufacturer: 'Alkem Laboratories',
      hsnCode: '30049099',
      gstRate: 12,
    },
  },
  {
    id: 'ocr-new-item',
    label: 'Montair LC (Cipla) — New SKU',
    barcode: '8901234500199',
    rawOcrText: `CIPLA LTD.\nMONTAIR LC TABLETS\nMontelukast 10mg + Levocetirizine 5mg\nB.No: ML26X77\nMFG: 10/2026  EXP: 09/2028\nM.R.P. Rs. 215.00 / 15 TABS`,
    confidence: 94.6,
    extracted: {
      medicineName: 'Montair LC Tablet',
      genericName: 'Montelukast 10mg + Levocetirizine 5mg',
      batchNumber: 'ML26X77',
      expiryDate: '2028-09-30',
      mrp: 215.0,
      purchasePrice: 162.0,
      quantity: 25,
      manufacturer: 'Cipla Ltd',
      hsnCode: '30049099',
      gstRate: 12,
    },
  },
];

export const parseRawOcrText = (text) => {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const batchMatch = text.match(/(?:B\.?No\.?|Batch)\s*[:-]?\s*([A-Z0-9-]+)/i);
  const expMatch = text.match(/EXP\s*[:-]?\s*(\d{2})[/-](\d{4})/i);
  const mrpMatch = text.match(/M\.?R\.?P\.?\s*(?:Rs\.?|₹)?\s*([\d.]+)/i);

  let expiryDate = '2028-06-30';
  if (expMatch) {
    const month = expMatch[1];
    const year = expMatch[2];
    expiryDate = `${year}-${month}-28`;
  }

  return {
    medicineName: lines[1] || lines[0] || 'Scanned Medicine',
    genericName: lines[2] || 'Composition extracted via OCR',
    batchNumber: batchMatch ? batchMatch[1].toUpperCase() : `OCR${Date.now().toString().slice(-5)}`,
    expiryDate,
    mrp: mrpMatch ? parseFloat(mrpMatch[1]) : 120.0,
    purchasePrice: mrpMatch ? Number((parseFloat(mrpMatch[1]) * 0.75).toFixed(2)) : 90.0,
    quantity: 20,
    manufacturer: lines[0] || 'Detected Pharma Ltd',
    hsnCode: '30049099',
    gstRate: 12,
  };
};

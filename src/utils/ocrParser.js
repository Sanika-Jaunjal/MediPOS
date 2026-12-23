import Tesseract from 'tesseract.js';

const MONTH_MAP = {
  JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06',
  JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12',
};

const lastDayOfMonth = (year, month) => {
  const y = Number(year);
  const m = Number(month);
  if (!y || !m || m < 1 || m > 12) return '28';
  return String(new Date(y, m, 0).getDate()).padStart(2, '0');
};

/**
 * Parse raw OCR text from a medicine box/strip into structured fields.
 */
export const parseMedicineOcrText = (text = '') => {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 1);

  const batchMatch = text.match(
    /(?:B\.?\s*No\.?|Batch(?:\s*No\.?)?|Lot(?:\s*No\.?)?)\s*[:.-]?\s*([A-Z0-9][A-Z0-9-/]{2,18})/i
  );

  // Expiry formats: EXP: 07/2028, EXP 07/28, EXP: JUL 2028, EXP 2028-07-31
  let expiryDate = '';
  const isoExp = text.match(/(?:EXP(?:IRY)?\.?\s*[:.-]?\s*)(\d{4})[-/](\d{2})[-/](\d{2})/i);
  const numExp = text.match(/(?:EXP(?:IRY)?\.?\s*[:.-]?\s*)(\d{2})[-/](\d{2,4})/i);
  const textExp = text.match(
    /(?:EXP(?:IRY)?\.?\s*[:.-]?\s*)(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*[\s-/]*(\d{2,4})/i
  );

  if (isoExp) {
    expiryDate = `${isoExp[1]}-${isoExp[2]}-${isoExp[3]}`;
  } else if (numExp) {
    const month = numExp[1].padStart(2, '0');
    const year = numExp[2].length === 2 ? `20${numExp[2]}` : numExp[2];
    expiryDate = `${year}-${month}-${lastDayOfMonth(year, month)}`;
  } else if (textExp) {
    const month = MONTH_MAP[textExp[1].toUpperCase()] || '12';
    const year = textExp[2].length === 2 ? `20${textExp[2]}` : textExp[2];
    expiryDate = `${year}-${month}-${lastDayOfMonth(year, month)}`;
  }

  const mrpMatch = text.match(
    /(?:M\.?\s*R\.?\s*P\.?|Rs\.?|INR|₹)\s*[:.-]?\s*(?:Rs\.?|INR|₹)?\s*(\d+(?:\.\d{1,2})?)/i
  );

  const packMatch = text.match(
    /(\d+\s*(?:x\s*\d+\s*)?(?:Tablets?|Tabs?|Capsules?|Caps?|Strips?|ml|mg|g)\b(?:\s*\/\s*Strip)?)/i
  );

  const boxStripMatch = text.match(/(\d+)\s*[xX×]\s*(\d+)\s*(?:Tablets?|Tabs?|Capsules?|Caps?|Strips?)/i);

  const mrp = mrpMatch ? parseFloat(mrpMatch[1]) : '';
  const purchasePrice = mrp ? Number((mrp * 0.75).toFixed(2)) : '';

  const filteredLines = lines.filter(
    (l) => !/^(?:B\.?No|Batch|MFG|EXP|M\.?R\.?P|INCL)/i.test(l)
  );

  return {
    medicineName: filteredLines[1] || filteredLines[0] || '',
    genericName: filteredLines[2] || '',
    manufacturer: filteredLines[0] || '',
    batchNumber: batchMatch ? batchMatch[1].toUpperCase() : '',
    expiryDate,
    mrp,
    purchasePrice,
    packSize: packMatch ? packMatch[1].trim() : '10 Tablets / Strip',
    stripsPerBox: boxStripMatch ? Number(boxStripMatch[1]) : undefined,
  };
};

/**
 * Run real Tesseract.js OCR on an image File, Blob, URL, or Canvas element.
 */
export const runTesseractOcr = async (imageSource, onProgress) => {
  const result = await Tesseract.recognize(imageSource, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof onProgress === 'function') {
        onProgress(Math.round((m.progress || 0) * 100));
      }
    },
  });

  const text = result?.data?.text || '';
  const confidence = Number((result?.data?.confidence || 0).toFixed(1));
  const extracted = parseMedicineOcrText(text);

  return {
    rawText: text.trim(),
    confidence,
    extracted,
  };
};

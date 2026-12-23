/**
 * Formatting, GST, expiry, and export utilities for MediPOS AI.
 */

export const formatINR = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getDaysUntilExpiry = (expiryDateStr) => {
  if (!expiryDateStr) return 999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDateStr);
  exp.setHours(0, 0, 0, 0);
  const diffMs = exp.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
};

export const getStockStatus = (medicine) => {
  const daysLeft = getDaysUntilExpiry(medicine.expiryDate);
  if (daysLeft < 0) {
    return { label: 'Expired', variant: 'danger', code: 'EXPIRED' };
  }
  if (daysLeft <= 30) {
    return { label: `Expiring (${daysLeft}d)`, variant: 'warning', code: 'EXPIRING_SOON' };
  }
  if (medicine.stock === 0) {
    return { label: 'Out of Stock', variant: 'danger', code: 'OUT_OF_STOCK' };
  }
  if (medicine.stock <= medicine.reorderLevel) {
    return { label: 'Low Stock', variant: 'amber', code: 'LOW_STOCK' };
  }
  return { label: 'In Stock', variant: 'success', code: 'IN_STOCK' };
};

export const calculateGSTBreakdown = (items, discountPercent = 0) => {
  let grossTotal = 0;
  let totalGst = 0;
  let taxableValue = 0;

  items.forEach((item) => {
    const lineMrp = item.mrp * item.qty;
    const discountedLine = lineMrp * (1 - discountPercent / 100);
    const gstRate = item.gstRate ?? 12;
    const base = discountedLine / (1 + gstRate / 100);
    const gstAmt = discountedLine - base;

    grossTotal += lineMrp;
    taxableValue += base;
    totalGst += gstAmt;
  });

  const discountAmount = grossTotal * (discountPercent / 100);
  const netPayable = grossTotal - discountAmount;

  return {
    grossTotal,
    discountAmount,
    taxableValue,
    cgst: totalGst / 2,
    sgst: totalGst / 2,
    totalGst,
    netPayable,
  };
};

export const exportToCSV = (filename, headers, rows) => {
  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

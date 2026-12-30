export const TIMELINE_STEPS = [
  { key: 'PLACED', label: 'Order Placed' },
  { key: 'PRESCRIPTION_REVIEW', label: 'Rx Verification' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PACKED', label: 'Packed' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export function getTimelineSteps(order) {
  return order?.requiresPrescription
    ? TIMELINE_STEPS
    : TIMELINE_STEPS.filter((step) => step.key !== 'PRESCRIPTION_REVIEW');
}

export function getTimelineStepIndex(order, steps = getTimelineSteps(order)) {
  if (!order?.status) return -1;

  let canonicalKey;
  switch (order.status) {
    case 'PENDING':
    case 'PLACED':
      canonicalKey = 'PLACED';
      break;
    case 'PRESCRIPTION_REVIEW':
      canonicalKey = 'PRESCRIPTION_REVIEW';
      break;
    case 'ACCEPTED':
      canonicalKey =
        order.requiresPrescription && order.prescriptionStatus !== 'APPROVED'
          ? 'PRESCRIPTION_REVIEW'
          : 'CONFIRMED';
      break;
    case 'PRESCRIPTION_VERIFIED':
    case 'CONFIRMED':
      canonicalKey = 'CONFIRMED';
      break;
    case 'PREPARING':
    case 'READY_FOR_PICKUP':
    case 'ASSIGNED_FOR_DELIVERY':
    case 'PACKED':
      canonicalKey = 'PACKED';
      break;
    case 'PICKED_UP':
    case 'OUT_FOR_DELIVERY':
      canonicalKey = 'OUT_FOR_DELIVERY';
      break;
    case 'DELIVERED':
      canonicalKey = 'DELIVERED';
      break;
    default:
      return -1;
  }

  const idx = steps.findIndex((step) => step.key === canonicalKey);
  if (idx !== -1) return idx;

  if (canonicalKey === 'PRESCRIPTION_REVIEW') {
    return steps.findIndex((step) => step.key === 'PLACED');
  }
  return -1;
}

export function getTimelineProgressPercent(currentIdx, totalSteps) {
  if (currentIdx < 0 || totalSteps <= 0) return 0;
  return Math.round(((currentIdx + 1) / totalSteps) * 100);
}

import type { DeliveryPriority, ParcelType, PricingQuote } from './types.ts';

const PARCEL_BASE_RATES: Record<ParcelType, number> = {
  Document: 9.5,
  'Standard Parcel': 15.0,
  'Fragile / Electronics': 24.0,
  'Heavy Freight': 42.0,
};

const PRIORITY_MULTIPLIERS: Record<DeliveryPriority, { multiplier: number; days: number; label: string }> = {
  Standard: { multiplier: 1.0, days: 4, label: '3–5 Business Days' },
  Express: { multiplier: 1.65, days: 2, label: '1–2 Business Days' },
  'Same-Day': { multiplier: 2.35, days: 0, label: 'Same-Day Priority (Under 8 hrs)' },
};

export function isValidParcelType(value: unknown): value is ParcelType {
  return (
    value === 'Document' ||
    value === 'Standard Parcel' ||
    value === 'Fragile / Electronics' ||
    value === 'Heavy Freight'
  );
}

export function isValidPriority(value: unknown): value is DeliveryPriority {
  return value === 'Standard' || value === 'Express' || value === 'Same-Day';
}

export function calculateShippingQuote(params: {
  parcelType: ParcelType;
  weightKg: number;
  priority: DeliveryPriority;
  insuredValue?: number;
}): PricingQuote {
  const safeWeight = Math.min(Math.max(Number(params.weightKg) || 0.5, 0.1), 500);
  const safeInsured = Math.min(Math.max(Number(params.insuredValue) || 0, 0), 50000);

  const baseRate = PARCEL_BASE_RATES[params.parcelType];
  const chargeableWeight = Math.max(0, safeWeight - 0.5);
  const perKgRate = params.parcelType === 'Heavy Freight' ? 2.1 : 2.75;
  const weightCharge = roundCurrency(chargeableWeight * perKgRate);

  const priorityConfig = PRIORITY_MULTIPLIERS[params.priority];
  const subtotalBeforePriority = baseRate + weightCharge;
  const priorityFee = roundCurrency(subtotalBeforePriority * (priorityConfig.multiplier - 1));
  const insuranceFee = safeInsured > 0 ? roundCurrency(Math.max(2.5, safeInsured * 0.015)) : 0;

  const preTax = subtotalBeforePriority + priorityFee + insuranceFee;
  const tax = roundCurrency(preTax * 0.08);
  const totalCost = roundCurrency(preTax + tax);

  const estDate = new Date();
  estDate.setDate(estDate.getDate() + priorityConfig.days);

  return {
    baseRate: roundCurrency(baseRate),
    weightCharge,
    priorityFee,
    insuranceFee,
    tax,
    totalCost,
    estimatedDeliveryDate: estDate.toISOString(),
    transitWindowLabel: priorityConfig.label,
  };
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

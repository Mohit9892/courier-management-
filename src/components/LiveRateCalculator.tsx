import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Calculator,
  Clock,
  Layers,
  ShieldCheck,
  Sparkles,
  Weight,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type { DeliveryPriority, ParcelType, PricingQuote } from '../types';

export interface QuotePrefill {
  parcelType: ParcelType;
  weightKg: number;
  priority: DeliveryPriority;
  insuredValue: number;
}

interface LiveRateCalculatorProps {
  onBookWithQuote: (prefill: QuotePrefill) => void;
}

const PARCEL_OPTIONS: { id: ParcelType; label: string; tag: string }[] = [
  { id: 'Document', label: 'Document', tag: 'From $9.50' },
  { id: 'Standard Parcel', label: 'Standard Parcel', tag: 'From $15.00' },
  { id: 'Fragile / Electronics', label: 'Fragile / Tech', tag: 'From $24.00' },
  { id: 'Heavy Freight', label: 'Heavy Freight', tag: 'From $42.00' },
];

const PRIORITY_OPTIONS: { id: DeliveryPriority; label: string; eta: string; badge: string }[] = [
  { id: 'Standard', label: 'Standard', eta: '3–5 Days', badge: '1.0×' },
  { id: 'Express', label: 'Express Air', eta: '1–2 Days', badge: '1.65×' },
  { id: 'Same-Day', label: 'Same-Day', eta: '< 8 Hours', badge: '2.35×' },
];

const BASE_RATES: Record<ParcelType, number> = {
  Document: 9.5,
  'Standard Parcel': 15.0,
  'Fragile / Electronics': 24.0,
  'Heavy Freight': 42.0,
};

function computeLocalEstimate(
  parcelType: ParcelType,
  weightKg: number,
  priority: DeliveryPriority,
  insuredValue: number,
): PricingQuote {
  const round = (v: number) => Math.round(v * 100) / 100;
  const baseRate = BASE_RATES[parcelType];
  const perKg = parcelType === 'Heavy Freight' ? 2.1 : 2.75;
  const weightCharge = round(Math.max(0, weightKg - 0.5) * perKg);
  const mult = priority === 'Same-Day' ? 2.35 : priority === 'Express' ? 1.65 : 1.0;
  const days = priority === 'Same-Day' ? 0 : priority === 'Express' ? 2 : 4;
  const sub = baseRate + weightCharge;
  const priorityFee = round(sub * (mult - 1));
  const insuranceFee = insuredValue > 0 ? round(Math.max(2.5, insuredValue * 0.015)) : 0;
  const preTax = sub + priorityFee + insuranceFee;
  const tax = round(preTax * 0.08);
  const est = new Date();
  est.setDate(est.getDate() + days);

  return {
    baseRate: round(baseRate),
    weightCharge,
    priorityFee,
    insuranceFee,
    tax,
    totalCost: round(preTax + tax),
    estimatedDeliveryDate: est.toISOString(),
    transitWindowLabel:
      priority === 'Same-Day'
        ? 'Same-Day Priority (Under 8 hrs)'
        : priority === 'Express'
          ? '1–2 Business Days'
          : '3–5 Business Days',
  };
}

export function LiveRateCalculator({ onBookWithQuote }: LiveRateCalculatorProps) {
  const [parcelType, setParcelType] = useState<ParcelType>('Fragile / Electronics');
  const [weightKg, setWeightKg] = useState<number>(6.5);
  const [priority, setPriority] = useState<DeliveryPriority>('Express');
  const [insuredEnabled, setInsuredEnabled] = useState<boolean>(true);
  const [insuredValue, setInsuredValue] = useState<number>(1200);
  const [quote, setQuote] = useState<PricingQuote>(() =>
    computeLocalEstimate('Fragile / Electronics', 6.5, 'Express', 1200),
  );
  const [synced, setSynced] = useState<boolean>(false);

  const effectiveInsured = insuredEnabled ? insuredValue : 0;

  useEffect(() => {
    setQuote(computeLocalEstimate(parcelType, weightKg, priority, effectiveInsured));
    const timer = setTimeout(() => {
      apiRequest<PricingQuote>('/pricing/calculate', {
        method: 'POST',
        body: {
          parcelType,
          weightKg,
          priority,
          insuredValue: effectiveInsured,
        },
      })
        .then((res) => {
          setQuote(res);
          setSynced(true);
        })
        .catch(() => {
          setSynced(false);
        });
    }, 180);

    return () => clearTimeout(timer);
  }, [parcelType, weightKg, priority, effectiveInsured]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Interactive Controls */}
        <div className="space-y-6 p-6 sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700 border border-blue-200/70">
                <Calculator className="h-4.5 w-4.5" />
              </span>
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Instant Rate Simulator
                </h3>
                <p className="text-xs text-slate-500">
                  Adjust parameters to lock in a live tariff before booking
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  synced ? 'bg-emerald-500' : 'bg-blue-500'
                }`}
              />
              {synced ? 'Synced with Rate Engine' : 'Live Estimate'}
            </span>
          </div>

          {/* Parcel Category Selector */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 uppercase tracking-wide">
              <Layers className="h-3.5 w-3.5 text-blue-600" />
              <span>Parcel Category</span>
            </label>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {PARCEL_OPTIONS.map((opt) => {
                const active = parcelType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setParcelType(opt.id)}
                    className={`relative rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-blue-600 text-slate-900'
                        : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="calc-parcel-pill"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-blue-50/80 border border-blue-600/30"
                      />
                    )}
                    <div className="relative z-10">
                      <p className="text-xs font-semibold">{opt.label}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">{opt.tag}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weight Slider */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="sim-weight"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 uppercase tracking-wide"
              >
                <Weight className="h-3.5 w-3.5 text-orange-500" />
                <span>Shipment Weight</span>
              </label>
              <span className="rounded-lg bg-[#0B132B] px-2.5 py-1 font-mono text-xs font-semibold text-white tabular-nums">
                {weightKg.toFixed(1)} kg
              </span>
            </div>
            <input
              id="sim-weight"
              type="range"
              min={0.5}
              max={60}
              step={0.5}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-orange-500"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-400">
              <span>0.5 kg</span>
              <span>15 kg</span>
              <span>30 kg</span>
              <span>60 kg</span>
            </div>
          </div>

          {/* Delivery Priority */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 uppercase tracking-wide">
              <Clock className="h-3.5 w-3.5 text-blue-600" />
              <span>Transit Priority</span>
            </label>
            <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1">
              {PRIORITY_OPTIONS.map((opt) => {
                const active = priority === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPriority(opt.id)}
                    className={`relative rounded-lg px-3 py-2 text-left transition-colors ${
                      active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="calc-priority-pill"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-lg bg-white shadow-sm"
                      />
                    )}
                    <div className="relative z-10 flex items-center justify-between gap-1">
                      <div>
                        <p className="text-xs font-semibold">{opt.label}</p>
                        <p className="text-[11px] text-slate-500">{opt.eta}</p>
                      </div>
                      <span className="hidden sm:inline font-mono text-[10px] font-semibold text-orange-600">
                        {opt.badge}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cargo Protection Toggle */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4.5 w-4.5 text-blue-700" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    Declared Value Cargo Coverage
                  </p>
                  <p className="text-[11px] text-slate-500">
                    1.5% coverage fee ($2.50 min) for full transit protection
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={insuredEnabled}
                onClick={() => setInsuredEnabled((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  insuredEnabled ? 'bg-blue-700' : 'bg-slate-300'
                }`}
              >
                <motion.span
                  layout
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow ${
                    insuredEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <AnimatePresence>
              {insuredEnabled && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 flex items-center gap-3 pt-3 border-t border-slate-200/80">
                    <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                      Insured Value ($):
                    </span>
                    <input
                      type="range"
                      min={100}
                      max={10000}
                      step={100}
                      value={insuredValue}
                      onChange={(e) => setInsuredValue(Number(e.target.value))}
                      className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-700"
                    />
                    <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      ${insuredValue.toLocaleString()}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Live Receipt / Quote Breakdown */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-zinc-900 via-zinc-900 to-teal-950 p-6 sm:p-8 text-white lg:col-span-5">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-teal-400 uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Itemized Waybill Quote</span>
              </span>
              <span className="font-mono text-xs text-zinc-300">{quote.transitWindowLabel}</span>
            </div>

            <div className="mt-6">
              <p className="text-xs text-slate-400">Estimated Total (incl. 8% tax)</p>
              <AnimatePresence mode="wait">
                <motion.p
                  key={quote.totalCost}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="mt-1 font-display text-4xl font-bold tracking-tight text-white tabular-nums sm:text-5xl"
                >
                  ${quote.totalCost.toFixed(2)}
                </motion.p>
              </AnimatePresence>
            </div>

            <dl className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <dt>Base Rate ({parcelType})</dt>
                <dd className="font-mono text-white tabular-nums">${quote.baseRate.toFixed(2)}</dd>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <dt>Weight Charge ({weightKg.toFixed(1)} kg)</dt>
                <dd className="font-mono text-white tabular-nums">
                  ${quote.weightCharge.toFixed(2)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <dt>Priority Handling ({priority})</dt>
                <dd className="font-mono text-orange-300 tabular-nums">
                  ${quote.priorityFee.toFixed(2)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <dt>Cargo Insurance</dt>
                <dd className="font-mono text-blue-200 tabular-nums">
                  ${quote.insuranceFee.toFixed(2)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-slate-400 border-t border-white/10 pt-2.5">
                <dt>Estimated Regulatory Tax (8%)</dt>
                <dd className="font-mono text-slate-200 tabular-nums">${quote.tax.toFixed(2)}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-8 space-y-3">
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() =>
                onBookWithQuote({
                  parcelType,
                  weightKg,
                  priority,
                  insuredValue: effectiveInsured,
                })
              }
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-500"
            >
              <span>Lock Rate &amp; Book Shipment</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
            <p className="text-center text-[11px] text-slate-400">
              Pre-fills your booking manifest with these exact parcel specs
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

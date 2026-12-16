import { motion } from 'motion/react';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  MapPin,
  Package,
  Printer,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { WaybillModal } from '../components/WaybillModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../lib/api';
import type {
  AppView,
  DeliveryPriority,
  ParcelType,
  PricingQuote,
  Shipment,
} from '../types';

import type { QuotePrefill } from '../components/LiveRateCalculator';

interface BookingPageProps {
  onNavigate: (view: AppView) => void;
  onTrackCreated: (trackingId: string) => void;
  onRequireAuth: () => void;
  initialQuote?: QuotePrefill | null;
}

const PARCEL_TYPES: ParcelType[] = [
  'Document',
  'Standard Parcel',
  'Fragile / Electronics',
  'Heavy Freight',
];

const PRIORITIES: DeliveryPriority[] = ['Standard', 'Express', 'Same-Day'];
const BOOKING_DRAFT_KEY = 'swiftship_booking_draft';

interface BookingDraft {
  senderName?: string;
  senderPhone?: string;
  senderEmail?: string;
  pickupAddress?: string;
  pickupCity?: string;
  receiverName?: string;
  receiverPhone?: string;
  deliveryAddress?: string;
  deliveryCity?: string;
  parcelType?: ParcelType;
  weightKg?: string;
  priority?: DeliveryPriority;
  insuredValue?: string;
  description?: string;
}

function loadBookingDraft(): BookingDraft {
  try {
    const raw = sessionStorage.getItem(BOOKING_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as BookingDraft) : {};
  } catch {
    return {};
  }
}

export function BookingPage({
  onNavigate,
  onTrackCreated,
  onRequireAuth,
  initialQuote,
}: BookingPageProps) {
  const { user, token } = useAuth();
  const toast = useToast();
  const [showWaybill, setShowWaybill] = useState(false);
  const [draft] = useState<BookingDraft>(() => loadBookingDraft());

  const [senderName, setSenderName] = useState(draft.senderName ?? user?.name ?? '');
  const [senderPhone, setSenderPhone] = useState(draft.senderPhone ?? user?.phone ?? '');
  const [senderEmail, setSenderEmail] = useState(draft.senderEmail ?? user?.email ?? '');
  const [pickupAddress, setPickupAddress] = useState(draft.pickupAddress ?? user?.address ?? '');
  const [pickupCity, setPickupCity] = useState(draft.pickupCity ?? 'San Francisco, CA');

  const [receiverName, setReceiverName] = useState(draft.receiverName ?? '');
  const [receiverPhone, setReceiverPhone] = useState(draft.receiverPhone ?? '');
  const [deliveryAddress, setDeliveryAddress] = useState(draft.deliveryAddress ?? '');
  const [deliveryCity, setDeliveryCity] = useState(draft.deliveryCity ?? 'Seattle, WA');

  const [parcelType, setParcelType] = useState<ParcelType>(
    initialQuote?.parcelType ?? draft.parcelType ?? 'Standard Parcel',
  );
  const [weightKg, setWeightKg] = useState<string>(
    initialQuote ? String(initialQuote.weightKg) : (draft.weightKg ?? '3.5'),
  );
  const [priority, setPriority] = useState<DeliveryPriority>(
    initialQuote?.priority ?? draft.priority ?? 'Express',
  );
  const [insuredValue, setInsuredValue] = useState<string>(
    initialQuote ? String(initialQuote.insuredValue) : (draft.insuredValue ?? '250'),
  );
  const [description, setDescription] = useState(draft.description ?? '');

  const [quote, setQuote] = useState<PricingQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedShipment, setConfirmedShipment] = useState<Shipment | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        BOOKING_DRAFT_KEY,
        JSON.stringify({
          senderName,
          senderPhone,
          senderEmail,
          pickupAddress,
          pickupCity,
          receiverName,
          receiverPhone,
          deliveryAddress,
          deliveryCity,
          parcelType,
          weightKg,
          priority,
          insuredValue,
          description,
        }),
      );
    } catch {
      // ignore storage errors
    }
  }, [
    senderName,
    senderPhone,
    senderEmail,
    pickupAddress,
    pickupCity,
    receiverName,
    receiverPhone,
    deliveryAddress,
    deliveryCity,
    parcelType,
    weightKg,
    priority,
    insuredValue,
    description,
  ]);

  useEffect(() => {
    if (user) {
      setSenderName((prev) => prev || user.name);
      setSenderPhone((prev) => prev || user.phone);
      setSenderEmail((prev) => prev || user.email);
      setPickupAddress((prev) => prev || user.address);
    }
  }, [user]);

  useEffect(() => {
    const parsedWeight = Number(weightKg);
    const parsedInsured = Number(insuredValue) || 0;
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0 || parsedWeight > 500) {
      setQuote(null);
      return;
    }

    const timer = setTimeout(() => {
      setQuoteLoading(true);
      apiRequest<PricingQuote>('/pricing/calculate', {
        method: 'POST',
        body: {
          parcelType,
          weightKg: parsedWeight,
          priority,
          insuredValue: Math.max(0, parsedInsured),
        },
      })
        .then((res) => setQuote(res))
        .catch(() => setQuote(null))
        .finally(() => setQuoteLoading(false));
    }, 180);

    return () => clearTimeout(timer);
  }, [parcelType, weightKg, priority, insuredValue]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user || !token) {
      onRequireAuth();
      return;
    }

    if (user.role === 'staff') {
      setError('Please sign in with a Customer or Admin account to create new bookings.');
      return;
    }

    const numericWeight = Number(weightKg);
    if (!Number.isFinite(numericWeight) || numericWeight <= 0 || numericWeight > 500) {
      setError('Parcel weight must be between 0.1 kg and 500 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ shipment: Shipment }>('/shipments', {
        method: 'POST',
        token,
        body: {
          senderName,
          senderPhone,
          senderEmail,
          pickupAddress,
          pickupCity,
          receiverName,
          receiverPhone,
          deliveryAddress,
          deliveryCity,
          parcelType,
          weightKg: numericWeight,
          priority,
          insuredValue: Math.max(0, Number(insuredValue) || 0),
          description,
        },
      });
      setConfirmedShipment(res.shipment);
      toast.success('Booking confirmed', `Waybill ${res.shipment.trackingId} is ready.`);
      try {
        sessionStorage.removeItem(BOOKING_DRAFT_KEY);
      } catch {
        // ignore storage errors
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedShipment) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35 }}
          className="rounded-2xl border border-slate-200 bg-white p-8"
        >
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="h-8 w-8 shrink-0" />
            <div>
              <p className="text-xs font-semibold tracking-wider uppercase">
                Courier Booking Confirmed
              </p>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                Waybill Generated &amp; Dispatch Queued
              </h1>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50/70 p-5">
            <p className="text-xs font-medium text-blue-800">Unique Tracking ID</p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {confirmedShipment.trackingId}
            </p>
            <p className="mt-2 text-xs text-slate-600">
              {confirmedShipment.pickupCity} → {confirmedShipment.deliveryCity} ·{' '}
              {confirmedShipment.priority} Priority · Est. Delivery{' '}
              {new Date(confirmedShipment.estimatedDeliveryDate).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-y border-slate-200 py-5 text-sm sm:grid-cols-4">
            <div>
              <p className="text-xs text-slate-500">Parcel Type</p>
              <p className="mt-0.5 font-semibold text-slate-900">{confirmedShipment.parcelType}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Weight</p>
              <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                {confirmedShipment.weightKg} kg
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Recipient</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {confirmedShipment.receiverName}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Paid</p>
              <p className="mt-0.5 font-mono font-bold text-orange-600 tabular-nums">
                ${confirmedShipment.totalCost.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onTrackCreated(confirmedShipment.trackingId)}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600"
            >
              <span>Track Live Timeline</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowWaybill(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B132B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              <Printer className="h-4 w-4" />
              <span>Print Waybill / PDF</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate(user?.role === 'admin' ? 'admin-dashboard' : 'customer-dashboard')
              }
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              View in Dashboard
            </button>
            <button
              type="button"
              onClick={() => setConfirmedShipment(null)}
              className="rounded-lg px-4 py-2.5 text-sm font-medium text-blue-700 hover:underline"
            >
              Book Another Parcel
            </button>
          </div>
        </motion.div>
        {showWaybill && (
          <WaybillModal shipment={confirmedShipment} onClose={() => setShowWaybill(false)} />
        )}
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-10 sm:px-6 lg:px-10 xl:px-14">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
            Automated Rate &amp; Waybill Engine
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Book a New Courier
          </h1>
          <p className="text-sm text-slate-600">
            Complete sender, recipient, and parcel specifications for real-time shipping cost
            calculation.
          </p>
        </div>

        {!user && (
          <button
            type="button"
            onClick={onRequireAuth}
            className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 whitespace-nowrap shrink-0"
          >
            <span>Sign in to save bookings to your history</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left 8 Columns: Form Sections */}
        <div className="space-y-6 lg:col-span-8">
          {/* Sender Section */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <MapPin className="h-4.5 w-4.5 text-blue-600" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                01. Sender &amp; Pickup Details
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Sender Name</label>
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Elena Vance"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Sender Phone</label>
                <input
                  type="tel"
                  required
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder="+1 (415) 555-0192"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Sender Email</label>
                <input
                  type="email"
                  required
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="dispatch@company.com"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Pickup City</label>
                <input
                  type="text"
                  required
                  value={pickupCity}
                  onChange={(e) => setPickupCity(e.target.value)}
                  placeholder="San Francisco, CA"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Pickup Street Address
                </label>
                <input
                  type="text"
                  required
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder="480 Townsend St, Suite 210"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>
          </section>

          {/* Receiver Section */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <Truck className="h-4.5 w-4.5 text-orange-500" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                02. Receiver &amp; Delivery Address
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Receiver Name</label>
                <input
                  type="text"
                  required
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  placeholder="Dr. Marcus Chen"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Receiver Phone
                </label>
                <input
                  type="tel"
                  required
                  value={receiverPhone}
                  onChange={(e) => setReceiverPhone(e.target.value)}
                  placeholder="+1 (206) 555-0144"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Destination City
                </label>
                <input
                  type="text"
                  required
                  value={deliveryCity}
                  onChange={(e) => setDeliveryCity(e.target.value)}
                  placeholder="Seattle, WA"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Delivery Street Address
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="1100 Madison St, Wing B"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>
          </section>

          {/* Parcel & Priority Section */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <Package className="h-4.5 w-4.5 text-blue-600" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                03. Parcel Specifications &amp; Priority
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Parcel Type</label>
                <select
                  value={parcelType}
                  onChange={(e) => setParcelType(e.target.value as ParcelType)}
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {PARCEL_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="500"
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Insured Value ($)
                </label>
                <input
                  type="number"
                  min="0"
                  max="50000"
                  value={insuredValue}
                  onChange={(e) => setInsuredValue(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Delivery Priority Tier
              </label>
              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {PRIORITIES.map((tier) => {
                  const active = priority === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setPriority(tier)}
                      className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-slate-900'
                          : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-sm font-semibold">{tier}</p>
                      <p className="text-xs text-slate-500">
                        {tier === 'Standard'
                          ? '3–5 business days'
                          : tier === 'Express'
                            ? '1–2 business days'
                            : 'Under 8 hrs direct'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Contents Description &amp; Handling Notes
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Precision optical sensors — keep upright"
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </section>
        </div>

        {/* Right 4 Columns: Live Cost Summary & Confirm */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-[#0B132B] p-6 text-white">
            <div className="flex items-center gap-2 border-b border-white/15 pb-4">
              <Calculator className="h-4.5 w-4.5 text-orange-400" />
              <h2 className="font-display text-lg font-bold">Automatic Cost Summary</h2>
            </div>

            {quoteLoading && !quote ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Calculating live tariff...
              </div>
            ) : quote ? (
              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between text-slate-300">
                  <span>Base Parcel Tariff ({parcelType})</span>
                  <span className="font-mono tabular-nums">${quote.baseRate.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Weight Surcharge ({weightKg} kg)</span>
                  <span className="font-mono tabular-nums">${quote.weightCharge.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Priority Speed ({priority})</span>
                  <span className="font-mono tabular-nums">${quote.priorityFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Cargo Protection</span>
                  <span className="font-mono tabular-nums">${quote.insuranceFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Regulatory Tax (8%)</span>
                  <span className="font-mono tabular-nums">${quote.tax.toFixed(2)}</span>
                </div>

                <div className="border-t border-white/15 pt-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold text-blue-200">Total Shipping Cost</span>
                    <span className="font-mono text-2xl font-bold text-orange-400 tabular-nums">
                      ${quote.totalCost.toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Transit window: <span className="text-slate-200">{quote.transitWindowLabel}</span>
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-blue-300 tabular-nums">
                    Est. Delivery:{' '}
                    {new Date(quote.estimatedDeliveryDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            ) : (
              <div className="py-6 text-xs text-orange-300">
                Enter a valid weight between 0.1 kg and 500 kg to calculate shipping charges.
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-lg border border-red-400/30 bg-red-500/20 px-3 py-2 text-xs text-red-100">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !quote}
              className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:opacity-60"
            >
              <span>
                {!user
                  ? 'Sign In & Confirm Booking'
                  : submitting
                    ? 'Confirming Waybill...'
                    : 'Confirm & Generate Waybill'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-blue-400" />
              <span>Eligible bookings can be cancelled prior to courier pickup.</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Box,
  Calculator,
  CheckCircle2,
  ChevronDown,
  MapPin,
  PackageSearch,
  Plane,
  Radio,
  Shield,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { AnimatedTruckScene } from '../components/AnimatedTruckScene';
import { LiveRateCalculator, type QuotePrefill } from '../components/LiveRateCalculator';
import { NetworkCoverageMap } from '../components/NetworkCoverageMap';
import { apiRequest } from '../lib/api';
import type { AppView, PublicStats } from '../types';

interface HomePageProps {
  onTrackSubmit: (trackingId: string) => void;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onBookWithQuote: (prefill: QuotePrefill) => void;
}

const SAMPLE_IDS = ['SWF-849201', 'SWF-731044', 'SWF-558912'];

const LIVE_TICKER_ITEMS = [
  'SWF-849201 · Out for Delivery in Seattle, WA',
  'SFO → SEA Express Air Corridor · 99.7% On-Time SLA',
  'NYC → BOS Electric Last-Mile Fleet · 52 Active Vans',
  'Chicago ORD Superhub · 34,000 Parcels Sorted Daily',
  'SWF-558912 · Cleared Denver Automated Bay 4',
  'Austin EV Depot · Sub-90-Min Metro Pickup Active',
];

const FAQS = [
  {
    q: 'How accurate is the Instant Rate Simulator before booking?',
    a: 'The simulator uses the exact same server-side tariff engine as checkout—computing base category rate, per-kilogram weight tiers, priority multiplier, optional 1.5% cargo coverage, and 8% regulatory tax.',
  },
  {
    q: 'Can customers, delivery couriers, and dispatch admins use separate portals?',
    a: 'Yes. SwiftShip Pro enforces JWT role-based authentication across three workspaces: Customer Portal (booking & tracking), Fleet Staff Portal (route updates & scans), and Admin Dispatch Console (assignments & KPIs).',
  },
  {
    q: 'How fast does tracking update at sortation hubs?',
    a: 'Every optical scan by fleet staff or automated hub conveyors immediately appends a timestamped checkpoint to the shipment timeline and updates the public tracking link.',
  },
  {
    q: 'Is cargo insurance optional for high-value electronics or medical freight?',
    a: 'Yes. You can toggle declared-value protection on any shipment up to $50,000; coverage is calculated at 1.5% of declared value ($2.50 minimum).',
  },
];

function ResilientImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0F1B3D] to-[#1E3A8A] p-6 text-blue-100 ${className ?? ''}`}
      >
        <Truck className="h-8 w-8 text-orange-400" />
        <span className="mt-2 text-xs font-medium text-center">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function HomePage({ onTrackSubmit, onNavigate, onBookWithQuote }: HomePageProps) {
  const [trackingInput, setTrackingInput] = useState('');
  const [inputError, setInputError] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [stats, setStats] = useState<PublicStats>({
    parcelsDelivered: 48206,
    activeShipments: 4,
    totalTracked: 6,
    activeCouriers: 140,
    onTimeRate: 99.4,
  });

  useEffect(() => {
    apiRequest<PublicStats>('/stats/public')
      .then((res) => setStats(res))
      .catch(() => {
        // Keep baseline stats on transient network errors
      });
  }, []);

  const handleTrack = (e: FormEvent) => {
    e.preventDefault();
    const clean = trackingInput.trim().toUpperCase();
    if (!clean) {
      setInputError('Enter a tracking ID such as SWF-849201');
      return;
    }
    setInputError('');
    onTrackSubmit(clean);
  };

  const services = [
    {
      num: '01.',
      title: 'Express Air Freight',
      metric: 'Next-morning arrival across 42 major hubs',
      description:
        'Temperature-monitored air corridors for urgent medical, electronic, and commercial parcels with guaranteed morning handoff.',
      image: '/src/assets/images/service_express_air_1796963376180.jpg',
      alt: 'SwiftShip Express Air Cargo Fleet',
      span: 'lg:col-span-2',
    },
    {
      num: '02.',
      title: 'Urban Last-Mile Fleet',
      metric: 'Sub-2-hour metro pickup windows',
      description:
        'All-electric city delivery vans routed dynamically around traffic congestion with live doorstep delivery confirmation.',
      image: '/src/assets/images/service_last_mile_1796963376561.jpg',
      alt: 'SwiftShip Last-Mile Electric Van',
      span: 'lg:col-span-1',
    },
    {
      num: '03.',
      title: 'Automated Hub Sortation',
      metric: '99.94% optical scan accuracy',
      description:
        'High-speed barcode conveyors and dedicated fragile cages keep high-value parcels separated from heavy palletized freight.',
      image: '/src/assets/images/service_warehouse_hub_1796963376345.jpg',
      alt: 'SwiftShip Automated Sortation Hub',
      span: 'lg:col-span-1',
    },
    {
      num: '04.',
      title: 'Transparent Rate & Dispatch Engine',
      metric: 'Instant weight and priority quoting',
      description:
        'Calculate exact shipping rates upfront based on parcel category, weight in kilograms, transit speed, and optional cargo coverage.',
      image: '',
      alt: 'Commercial Dispatch',
      span: 'lg:col-span-2',
    },
  ];

  const steps = [
    {
      step: '01',
      title: 'Quote & Book Online',
      detail:
        'Enter sender, recipient, parcel weight, and priority tier for an instant locked-in shipping rate.',
      icon: Box,
    },
    {
      step: '02',
      title: 'Doorstep Courier Pickup',
      detail:
        'Our nearest dispatched courier scans your parcel at pickup and initiates your live tracking link.',
      icon: Truck,
    },
    {
      step: '03',
      title: 'Automated Hub Transit',
      detail:
        'Parcels move through optical sortation hubs with real-time checkpoint updates across every leg.',
      icon: Plane,
    },
    {
      step: '04',
      title: 'Verified Delivery Proof',
      detail:
        'Recipient signature and timestamped completion close the chain in your customer dashboard.',
      icon: CheckCircle2,
    },
  ];

  const testimonials = [
    {
      quote:
        'Switching our diagnostic shipments to SwiftShip Pro cut regional transit delays by 62% across 14 clinics over six months. Dispatch teams always know the exact hub a crate is clearing.',
      name: 'Elena Vance',
      role: 'VP of Supply Chain, Apex Medical Supply',
      metric: '62% fewer regional transit delays',
      avatar: '/src/assets/images/avatar_testimonial_1_1796963376738.jpg',
    },
    {
      quote:
        'We moved 1,400 monthly retail and hardware fulfillment parcels onto SwiftShip Pro. Automated weight quoting and same-day pickup scheduling saved our operations team 11 hours every week.',
      name: 'Marcus Thornton',
      role: 'Operations Founder, Kestrel Hardware Co.',
      metric: '11 hrs/week saved on dispatch ops',
      avatar: '/src/assets/images/avatar_testimonial_2_1796963375881.jpg',
    },
  ];

  return (
    <div className="bg-[#fafaf9] bg-subtle-grid transition-colors duration-300 dark:bg-zinc-950">
      {/* HERO SECTION — Airy Editorial Split */}
      <section className="relative overflow-hidden border-b border-zinc-200/80 bg-gradient-to-b from-white via-[#fafaf9] to-[#f4f4f2] text-zinc-900 dark:border-zinc-800/80 dark:from-zinc-950 dark:via-zinc-950 dark:to-zinc-900 dark:text-zinc-100">
        {/* Ambient animated gradient auras */}
        <motion.div
          aria-hidden="true"
          animate={{ x: [0, 36, 0], y: [0, -24, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-teal-500/10 blur-3xl dark:bg-teal-500/15"
        />
        <motion.div
          aria-hidden="true"
          animate={{ x: [0, -28, 0], y: [0, 28, 0], scale: [1, 1.06, 1] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
          className="pointer-events-none absolute -right-24 top-16 h-[380px] w-[380px] rounded-full bg-slate-400/15 blur-3xl dark:bg-zinc-700/20"
        />

        <div className="relative z-10 w-full px-4 py-14 sm:px-6 sm:py-20 lg:px-10 xl:px-14">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            {/* Left Column: Headline + Track Parcel Form */}
            <motion.div
              initial={{ opacity: 0, y: 22, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-between gap-8 lg:col-span-6"
            >
              <div className="space-y-5">
                <motion.div
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.45, delay: 0.1 }}
                  className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3.5 py-1.5 text-xs font-medium text-teal-800 backdrop-blur-sm dark:border-teal-800/60 dark:bg-teal-950/60 dark:text-teal-300"
                >
                  <span className="h-2 w-2 rounded-full bg-teal-500 animate-pulse" />
                  <span>Network Online · 42 Hubs · 99.4% SLA</span>
                </motion.div>

                <h1
                  className="font-display text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl lg:text-6xl"
                  style={{ textWrap: 'balance' }}
                >
                  Precision Logistics.{' '}
                  <span className="bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 bg-clip-text text-transparent dark:from-teal-400 dark:to-emerald-400">
                    Delivered Effortlessly.
                  </span>
                </h1>
                <p className="max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-lg">
                  Book pickups in under a minute, simulate exact tariffs upfront, and follow every
                  checkpoint from automated sortation bay to doorstep signature.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <motion.button
                    type="button"
                    whileHover={{ y: -2, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onNavigate('book')}
                    className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-zinc-900/10 transition-colors hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500"
                  >
                    <span>Book Courier</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ y: -2, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onNavigate('home', 'rate-simulator')}
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 shadow-xs transition-colors hover:border-teal-500/50 hover:bg-teal-50/40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <Calculator className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    <span>Rate Simulator</span>
                  </motion.button>
                  <button
                    type="button"
                    onClick={() => onNavigate('auth')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-teal-700 transition-colors hover:text-zinc-900 dark:text-teal-400 dark:hover:text-white"
                  >
                    <span>Sign In to Portal →</span>
                  </button>
                </div>
              </div>

              {/* Track Shipment Input Card */}
              <motion.div
                initial={{ opacity: 0, y: 16, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="relative overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/95 p-5 sm:p-6 shadow-xl shadow-zinc-900/5 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/90"
              >
                <form onSubmit={handleTrack} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="hero-track-id"
                      className="block text-xs font-semibold tracking-wide text-teal-700 uppercase dark:text-teal-400"
                    >
                      Live Shipment Tracking
                    </label>
                    <span className="font-mono text-[11px] text-zinc-400">
                      Real-Time Waybill Lookup
                    </span>
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                      <PackageSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-zinc-400" />
                      <input
                        id="hero-track-id"
                        type="text"
                        value={trackingInput}
                        onChange={(e) => {
                          setTrackingInput(e.target.value);
                          if (inputError) setInputError('');
                        }}
                        placeholder="Enter Tracking ID (e.g. SWF-849201)"
                        className="h-12 w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-4 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                      />
                    </div>
                    <motion.button
                      whileHover={{ y: -1, scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                    >
                      <span>Track Parcel</span>
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>
                  </div>
                  {inputError && <p className="text-xs text-red-600 dark:text-red-400">{inputError}</p>}
                </form>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3.5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>Sample IDs:</span>
                    {SAMPLE_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onTrackSubmit(id)}
                        className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-teal-700 transition-colors hover:bg-teal-100 dark:bg-zinc-800 dark:text-teal-300 dark:hover:bg-teal-950"
                      >
                        {id}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] text-zinc-400">
                    Press <kbd className="font-mono text-zinc-600 dark:text-zinc-300">Ctrl+K</kbd> anywhere
                  </span>
                </div>
              </motion.div>
            </motion.div>

            {/* Right Column: Hero Fleet Photo + Interactive Animated 3D Delivery Truck */}
            <motion.div
              initial={{ opacity: 0, y: 22, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-between gap-4 lg:col-span-6"
            >
              <div className="group relative h-44 overflow-hidden rounded-2xl border border-zinc-200/80 shadow-md sm:h-52 dark:border-zinc-800">
                <ResilientImage
                  src="/src/assets/images/hero_logistics_fleet_1796963374198.jpg"
                  alt="SwiftShip Pro modern electric courier fleet hub at dusk"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-zinc-100">
                  <span className="font-medium">Central Electric Dispatch Terminal</span>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-teal-200 tabular-nums backdrop-blur-sm">
                    42 Metro Hubs
                  </span>
                </div>
              </div>

              <AnimatedTruckScene onSelectTracking={onTrackSubmit} />
            </motion.div>
          </div>

          {/* Full-width 4-column Animated Statistics Strip */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-zinc-200/80 pt-8 dark:border-zinc-800 lg:grid-cols-4">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4 }}
            >
              <p className="font-display text-3xl font-bold text-zinc-900 dark:text-zinc-50 sm:text-4xl">
                <AnimatedCounter value={stats.parcelsDelivered} suffix="+" />
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 sm:text-sm">Parcels Delivered Safely</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: 0.06 }}
            >
              <p className="font-display text-3xl font-bold text-teal-700 dark:text-teal-400 sm:text-4xl">
                <AnimatedCounter value={stats.onTimeRate} decimals={1} suffix="%" />
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 sm:text-sm">Verified On-Time Arrival</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: 0.12 }}
            >
              <p className="font-display text-3xl font-bold text-zinc-900 dark:text-zinc-50 sm:text-4xl">
                <AnimatedCounter value={stats.activeCouriers} suffix="+" />
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 sm:text-sm">Active Fleet Couriers</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: 0.18 }}
            >
              <p className="font-display text-3xl font-bold text-zinc-700 dark:text-zinc-300 sm:text-4xl">
                <AnimatedCounter value={42} />
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 sm:text-sm">Automated Sortation Hubs</p>
            </motion.div>
          </div>
        </div>

        {/* Live Telemetry Marquee Strip */}
        <div className="border-t border-zinc-200/80 bg-zinc-900 py-2.5 overflow-hidden dark:border-zinc-800 dark:bg-black/60">
          <motion.div
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
            className="flex w-max items-center gap-8 whitespace-nowrap"
          >
            {[...LIVE_TICKER_ITEMS, ...LIVE_TICKER_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-2 font-mono text-xs text-zinc-300"
              >
                <Radio className="h-3 w-3 text-teal-400" />
                <span>{item}</span>
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {/* INTERACTIVE RATE SIMULATOR SECTION */}
      <section id="rate-simulator" className="w-full px-4 pt-16 sm:px-6 sm:pt-20 lg:px-10 xl:px-14">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end"
        >
          <div className="max-w-2xl space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-orange-600 uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Interactive Tariff Calculator</span>
            </p>
            <h2
              className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Simulate shipping costs in real time before you dispatch
            </h2>
          </div>
          <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Zero hidden surcharges. Lock your quote here and carry the specs straight into booking.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45, delay: 0.06 }}
        >
          <LiveRateCalculator onBookWithQuote={onBookWithQuote} />
        </motion.div>
      </section>

      {/* SERVICES BENTO GRID */}
      <section id="services" className="w-full px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-8 dark:border-slate-800 md:flex-row md:items-end"
        >
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase dark:text-teal-400">
              Core Logistics Capabilities
            </p>
            <h2
              className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Engineered for urgent parcels and scheduled commercial routes
            </h2>
          </div>
          <motion.button
            type="button"
            whileHover={{ y: -2, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onNavigate('book')}
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>Calculate Rate &amp; Book</span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        </motion.div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {services.map((service, idx) => (
            <motion.article
              key={service.title}
              initial={{ opacity: 0, y: 24, filter: 'blur(4px)' }}
              whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -6, transition: { type: 'spring', stiffness: 340, damping: 24 } }}
              className={`group overflow-hidden rounded-2xl border border-zinc-200/90 bg-white transition-all duration-300 hover:border-teal-500/50 hover:shadow-[0_20px_44px_-16px_rgba(15,118,110,0.16)] dark:border-zinc-800 dark:bg-zinc-900/90 ${service.span}`}
            >
              {service.image ? (
                <div className="grid h-full grid-cols-1 sm:grid-cols-12">
                  <div
                    className={`relative overflow-hidden ${
                      service.span.includes('col-span-2') ? 'sm:col-span-5' : 'sm:col-span-12 h-48'
                    }`}
                  >
                    <ResilientImage
                      src={service.image}
                      alt={service.alt}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div
                    className={`flex flex-col justify-between p-6 ${
                      service.span.includes('col-span-2') ? 'sm:col-span-7' : 'sm:col-span-12'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-orange-600">
                          {service.num}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{service.metric}</span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-slate-900">
                        {service.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-slate-600">
                        {service.description}
                      </p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => onNavigate('book')}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 transition-colors hover:text-orange-600"
                      >
                        <span>Schedule pickup</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="relative flex h-full flex-col justify-between overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-900 to-teal-950 p-6 sm:p-8 text-white">
                  <div className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-teal-400/10 to-transparent animate-shimmer" />
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center gap-2 text-xs text-teal-200">
                      <span className="font-mono font-semibold text-teal-400">{service.num}</span>
                      <span aria-hidden="true">·</span>
                      <span>{service.metric}</span>
                    </div>
                    <h3 className="font-display text-2xl font-bold text-white">{service.title}</h3>
                    <p className="max-w-xl text-sm leading-relaxed text-slate-300">
                      {service.description}
                    </p>
                  </div>

                  <div className="relative z-10 mt-6 grid grid-cols-1 gap-4 border-t border-white/15 pt-5 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-slate-400">Standard Tier</p>
                      <p className="mt-0.5 font-mono text-base font-semibold text-white tabular-nums">
                        From $9.50
                      </p>
                      <p className="text-xs text-slate-400">3–5 business days</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Express Air</p>
                      <p className="mt-0.5 font-mono text-base font-semibold text-orange-400 tabular-nums">
                        1.65× priority
                      </p>
                      <p className="text-xs text-slate-400">1–2 business days</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Same-Day Courier</p>
                      <p className="mt-0.5 font-mono text-base font-semibold text-blue-300 tabular-nums">
                        Under 8 hrs
                      </p>
                      <p className="text-xs text-slate-400">Direct metro dispatch</p>
                    </div>
                  </div>
                </div>
              )}
            </motion.article>
          ))}
        </div>
      </section>

      {/* INTERACTIVE NETWORK HUB MAP */}
      <section id="network-map" className="w-full px-4 pb-16 sm:px-6 sm:pb-24 lg:px-10 xl:px-14">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45 }}
        >
          <NetworkCoverageMap onBookPickup={() => onNavigate('book')} />
        </motion.div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" className="border-y border-slate-200/80 bg-white/95 transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="w-full px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl space-y-2"
          >
            <p className="text-xs font-semibold tracking-wider text-orange-600 uppercase">
              Dispatch Workflow
            </p>
            <h2
              className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              From booking confirmation to verified signature in four clear stages
            </h2>
          </motion.div>

          <div className="relative mt-12">
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute left-10 right-10 top-10 hidden h-[2px] origin-left bg-gradient-to-r from-blue-500 via-orange-400 to-blue-600 lg:block"
            />

            <div className="relative z-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.38, delay: idx * 0.08 }}
                    whileHover={{ y: -3 }}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/90 p-6 transition-shadow hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-md bg-blue-50 px-2.5 py-1 font-mono text-xs font-semibold text-blue-700 border border-blue-200/60">
                          Step {item.step}
                        </span>
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 shadow-xs">
                          <Icon className="h-4.5 w-4.5 text-orange-500" />
                        </span>
                      </div>
                      <h3 className="mt-5 font-display text-lg font-bold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.detail}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS, FAQ & CONVERSION */}
      <section className="w-full px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4 lg:col-span-4"
          >
            <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase dark:text-blue-400">
              Verified Client Outcomes
            </p>
            <h2
              className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              Trusted by operations teams that cannot afford missed windows
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Every customer account gets live tracking timelines, instant rate calculation, and
              role-verified delivery handoffs.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onNavigate('auth')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
              >
                <span>Open Customer Portal</span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:col-span-8">
            {testimonials.map((t, idx) => (
              <motion.blockquote
                key={t.name}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                whileHover={{ y: -3 }}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-md"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
                    <Shield className="h-4 w-4 text-orange-500" />
                    <span>{t.metric}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700">“{t.quote}”</p>
                </div>

                <footer className="mt-6 flex items-center gap-3.5 border-t border-slate-100 pt-4">
                  <ResilientImage
                    src={t.avatar}
                    alt={t.name}
                    className="h-11 w-11 rounded-full object-cover border border-slate-200"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.role}</p>
                  </div>
                </footer>
              </motion.blockquote>
            ))}
          </div>
        </div>

        {/* Interactive FAQ Accordion */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="mt-20 grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          <div className="lg:col-span-4 space-y-2">
            <p className="text-xs font-semibold tracking-wider text-orange-600 uppercase">
              Operations FAQ
            </p>
            <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Common dispatch &amp; security questions
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Everything you need to know about tariffs, multi-role portals, and parcel insurance.
            </p>
          </div>
          <div className="space-y-3 lg:col-span-8">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-slate-900">{faq.q}</span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                      className="shrink-0 text-slate-400"
                    >
                      <ChevronDown className="h-4.5 w-4.5" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                          {faq.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Bottom Action Banner */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="relative mt-16 flex flex-col items-start justify-between gap-6 overflow-hidden rounded-2xl bg-gradient-to-r from-zinc-900 via-zinc-900 to-teal-950 p-8 text-white shadow-xl sm:flex-row sm:items-center sm:p-10"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-teal-500/20 blur-3xl" />
          <div className="relative z-10 space-y-2">
            <h3 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to dispatch your next shipment?
            </h3>
            <p className="max-w-xl text-sm text-zinc-300">
              Create a customer account, calculate shipping fees automatically, or sign in to the
              delivery fleet and admin control portals.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigate('book')}
              className="rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-500 whitespace-nowrap"
            >
              Book New Courier
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigate('track')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap"
            >
              <MapPin className="h-4 w-4 text-teal-400" />
              <span>Track Shipment</span>
            </motion.button>
          </div>
        </motion.div>
      </section>
    </div>
  );
}

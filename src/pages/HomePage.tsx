import { motion } from 'motion/react';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Clock,
  MapPin,
  PackageSearch,
  Plane,
  Shield,
  Truck,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { AnimatedTruckScene } from '../components/AnimatedTruckScene';
import { apiRequest } from '../lib/api';
import type { AppView, PublicStats } from '../types';

interface HomePageProps {
  onTrackSubmit: (trackingId: string) => void;
  onNavigate: (view: AppView) => void;
}

const SAMPLE_IDS = ['SWF-849201', 'SWF-731044', 'SWF-558912'];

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

export function HomePage({ onTrackSubmit, onNavigate }: HomePageProps) {
  const [trackingInput, setTrackingInput] = useState('');
  const [inputError, setInputError] = useState('');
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
      detail: 'Enter sender, recipient, parcel weight, and priority tier for an instant locked-in shipping rate.',
      icon: Box,
    },
    {
      step: '02',
      title: 'Doorstep Courier Pickup',
      detail: 'Our nearest dispatched courier scans your parcel at pickup and initiates your live tracking link.',
      icon: Truck,
    },
    {
      step: '03',
      title: 'Automated Hub Transit',
      detail: 'Parcels move through optical sortation hubs with real-time checkpoint updates across every leg.',
      icon: Plane,
    },
    {
      step: '04',
      title: 'Verified Delivery Proof',
      detail: 'Recipient signature and timestamped completion close the chain in your customer dashboard.',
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
    <div className="bg-slate-50">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#0B132B] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            {/* Left Column: Headline + Track Parcel Form */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-between gap-8 lg:col-span-6"
            >
              <div className="space-y-5">
                <p className="text-xs font-semibold tracking-wider text-orange-400 uppercase">
                  Nationwide Express &amp; Commercial Courier Network
                </p>
                <h1
                  className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl"
                  style={{ textWrap: 'balance' }}
                >
                  Your Parcel. Our Priority.
                </h1>
                <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                  Book pickups in under a minute, calculate exact rates upfront, and follow every
                  checkpoint from dispatch bay to doorstep delivery.
                </p>
              </div>

              {/* Track Shipment Input Card */}
              <div className="rounded-2xl border border-white/15 bg-[#121D3D] p-5 sm:p-6">
                <form onSubmit={handleTrack} className="space-y-3">
                  <label
                    htmlFor="hero-track-id"
                    className="block text-xs font-semibold tracking-wide text-blue-200 uppercase"
                  >
                    Live Shipment Tracking
                  </label>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                      <PackageSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
                      <input
                        id="hero-track-id"
                        type="text"
                        value={trackingInput}
                        onChange={(e) => {
                          setTrackingInput(e.target.value);
                          if (inputError) setInputError('');
                        }}
                        placeholder="Enter Tracking ID (e.g. SWF-849201)"
                        className="h-12 w-full rounded-lg border border-white/15 bg-[#0B132B] pl-10 pr-4 font-mono text-sm text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                    </div>
                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-orange-500 px-6 text-sm font-semibold text-white transition-colors hover:bg-orange-600 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                    >
                      <span>Track Parcel</span>
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>
                  </div>
                  {inputError && <p className="text-xs text-orange-300">{inputError}</p>}
                </form>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5 text-xs text-slate-300">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-400">Sample IDs:</span>
                    {SAMPLE_IDS.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onTrackSubmit(id)}
                        className="font-mono text-blue-300 underline decoration-blue-400/40 underline-offset-4 transition-colors hover:text-orange-300"
                      >
                        {id}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('book')}
                    className="font-semibold text-white transition-colors hover:text-orange-400 whitespace-nowrap"
                  >
                    Book a Courier →
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Right Column: Hero Fleet Photo + Animated 3D Delivery Truck & Moving Road */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-between gap-4 lg:col-span-6"
            >
              <div className="relative h-48 overflow-hidden rounded-2xl border border-white/15 sm:h-56">
                <ResilientImage
                  src="/src/assets/images/hero_logistics_fleet_1796963374198.jpg"
                  alt="SwiftShip Pro modern electric courier fleet hub at dusk"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B132B]/90 via-[#0B132B]/25 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-slate-200">
                  <span className="font-medium">Central Electric Dispatch Terminal</span>
                  <span className="font-mono text-blue-200 tabular-nums">42 Metro Hubs</span>
                </div>
              </div>

              <AnimatedTruckScene />
            </motion.div>
          </div>

          {/* Full-width 4-column Animated Statistics Strip below Hero Split */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-white/15 pt-8 lg:grid-cols-4">
            <div>
              <p className="font-display text-3xl font-bold text-white sm:text-4xl">
                <AnimatedCounter value={stats.parcelsDelivered} suffix="+" />
              </p>
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">Parcels Delivered Safely</p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-orange-400 sm:text-4xl">
                <AnimatedCounter value={stats.onTimeRate} decimals={1} suffix="%" />
              </p>
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">Verified On-Time Arrival</p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-white sm:text-4xl">
                <AnimatedCounter value={stats.activeCouriers} suffix="+" />
              </p>
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">Active Fleet Couriers</p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold text-blue-400 sm:text-4xl">
                <AnimatedCounter value={42} />
              </p>
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">Automated Sortation Hubs</p>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICES BENTO GRID */}
      <section id="services" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
              Core Logistics Capabilities
            </p>
            <h2
              className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              Engineered for urgent parcels and scheduled commercial routes
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('book')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B132B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>Calculate Rate &amp; Book</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {services.map((service, idx) => (
            <motion.article
              key={service.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              whileHover={{ y: -3 }}
              className={`group overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-md ${service.span}`}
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
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full flex-col justify-between bg-[#0B132B] p-6 sm:p-8 text-white">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs text-blue-200">
                      <span className="font-mono font-semibold text-orange-400">{service.num}</span>
                      <span aria-hidden="true">·</span>
                      <span>{service.metric}</span>
                    </div>
                    <h3 className="font-display text-2xl font-bold text-white">{service.title}</h3>
                    <p className="max-w-xl text-sm leading-relaxed text-slate-300">
                      {service.description}
                    </p>
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/15 pt-5 sm:grid-cols-3">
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

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold tracking-wider text-orange-600 uppercase">
              Dispatch Workflow
            </p>
            <h2
              className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              From booking confirmation to verified signature in four clear stages
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.35, delay: idx * 0.07 }}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-semibold text-blue-700">
                        Step {item.step}
                      </span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-700">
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
      </section>

      {/* TESTIMONIALS & CONVERSION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-4">
            <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
              Verified Client Outcomes
            </p>
            <h2
              className="font-display text-3xl font-bold tracking-tight text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              Trusted by operations teams that cannot afford missed windows
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Every customer account gets live tracking timelines, instant rate calculation, and
              role-verified delivery handoffs.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
              >
                <span>Open Customer Portal</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:col-span-8">
            {testimonials.map((t, idx) => (
              <motion.blockquote
                key={t.name}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6"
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

        {/* Bottom Action Banner */}
        <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-2xl bg-[#0B132B] p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <div className="space-y-2">
            <h3 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to dispatch your next shipment?
            </h3>
            <p className="max-w-xl text-sm text-slate-300">
              Create a customer account, calculate shipping fees automatically, or sign in to the
              delivery fleet and admin control portals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="rounded-lg bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-600 whitespace-nowrap"
            >
              Book New Courier
            </button>
            <button
              type="button"
              onClick={() => onNavigate('track')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 whitespace-nowrap"
            >
              <MapPin className="h-4 w-4 text-blue-300" />
              <span>Track Shipment</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

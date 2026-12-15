import { AnimatePresence, motion } from 'motion/react';
import { Gauge, Navigation, Package, ShieldCheck, Thermometer } from 'lucide-react';
import { useState } from 'react';

interface CorridorSpec {
  id: string;
  label: string;
  origin: string;
  destination: string;
  trackingId: string;
  tier: string;
  eta: string;
  speedMph: string;
  temp: string;
  roadDuration: number;
  progressPct: number;
}

const CORRIDORS: CorridorSpec[] = [
  {
    id: 'west',
    label: 'West Air-Ground',
    origin: 'San Francisco Hub',
    destination: 'Seattle Metro Corridor',
    trackingId: 'SWF-849201',
    tier: 'Priority Air · 6.4 kg',
    eta: 'ETA 11:40 AM',
    speedMph: '64 mph',
    temp: '4.2 °C',
    roadDuration: 1.15,
    progressPct: 78,
  },
  {
    id: 'east',
    label: 'Northeast Express',
    origin: 'New York JFK Hub',
    destination: 'Boston Back Bay',
    trackingId: 'SWF-731044',
    tier: 'Same-Day EV · 1.8 kg',
    eta: 'Arriving 22 min',
    speedMph: '52 mph',
    temp: 'Ambient',
    roadDuration: 1.45,
    progressPct: 92,
  },
  {
    id: 'south',
    label: 'Central Linehaul',
    origin: 'Austin South Depot',
    destination: 'Atlanta Sortation',
    trackingId: 'SWF-419822',
    tier: 'Express Freight · 4.8 kg',
    eta: 'ETA Tomorrow',
    speedMph: '68 mph',
    temp: '18.5 °C',
    roadDuration: 0.95,
    progressPct: 46,
  },
];

export function AnimatedTruckScene({
  onSelectTracking,
}: {
  onSelectTracking?: (trackingId: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>('west');
  const active = CORRIDORS.find((c) => c.id === selectedId) ?? CORRIDORS[0];

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#0F1B3D] via-[#0B132B] to-[#081024] p-5 sm:p-6 shadow-2xl">
      {/* Subtle architectural grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* Interactive Corridor Selector */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {CORRIDORS.map((corridor) => {
            const isSelected = corridor.id === active.id;
            return (
              <button
                key={corridor.id}
                type="button"
                onClick={() => setSelectedId(corridor.id)}
                className={`relative rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  isSelected ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="truck-corridor-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-white/12 border border-white/15"
                  />
                )}
                <span className="relative z-10">{corridor.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-300 tabular-nums">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Live Telemetry</span>
        </div>
      </div>

      {/* Top Route Readout */}
      <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-3">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-2 text-xs font-medium text-blue-200"
          >
            <Navigation className="h-3.5 w-3.5 text-orange-400" />
            <span>{active.origin}</span>
            <span aria-hidden="true" className="text-slate-500">
              →
            </span>
            <span className="text-white">{active.destination}</span>
          </motion.div>
        </AnimatePresence>

        <div className="flex items-center gap-3 font-mono text-[11px] text-slate-300 tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Gauge className="h-3 w-3 text-blue-400" />
            {active.speedMph}
          </span>
          <span className="inline-flex items-center gap-1">
            <Thermometer className="h-3 w-3 text-orange-400" />
            {active.temp}
          </span>
        </div>
      </div>

      {/* Floating Parcel Cards + Isometric Courier Truck */}
      <div className="relative z-10 mt-5 h-56 sm:h-60 flex flex-col justify-end">
        {/* Floating parcel 1 (Clickable to track) */}
        <AnimatePresence mode="wait">
          <motion.button
            key={active.trackingId}
            type="button"
            onClick={() => onSelectTracking?.(active.trackingId)}
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: [0, -7, 0], rotate: [-1, 1, -1], scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{
              y: { duration: 4.2, repeat: Infinity, ease: 'easeInOut' },
              rotate: { duration: 4.2, repeat: Infinity, ease: 'easeInOut' },
              opacity: { duration: 0.2 },
              scale: { duration: 0.2 },
            }}
            className="absolute left-2 top-1 z-20 flex items-center gap-3 rounded-xl border border-white/15 bg-[#162447]/95 px-3.5 py-2 text-left shadow-lg transition-colors hover:border-orange-400/50"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/20 text-orange-400">
              <Package className="h-4 w-4" />
            </div>
            <div>
              <p className="font-mono text-xs font-medium text-white tabular-nums">
                {active.trackingId}
              </p>
              <p className="text-[11px] text-blue-200/80">{active.tier}</p>
            </div>
          </motion.button>
        </AnimatePresence>

        {/* Floating ETA chip */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${active.id}-eta`}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, y: [0, 6, 0], rotate: [1, -1, 1], scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{
              y: { duration: 3.6, repeat: Infinity, ease: 'easeInOut', delay: 0.4 },
              rotate: { duration: 3.6, repeat: Infinity, ease: 'easeInOut', delay: 0.4 },
              opacity: { duration: 0.2 },
            }}
            className="absolute right-2 top-4 z-20 hidden sm:flex items-center gap-2 rounded-xl border border-blue-400/25 bg-[#142244]/95 px-3 py-2 shadow-lg"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-orange-400" />
            <span className="font-mono text-xs text-blue-100 tabular-nums">{active.eta}</span>
          </motion.div>
        </AnimatePresence>

        {/* Animated 3D-Perspective Delivery Truck SVG */}
        <motion.div
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          className="relative z-10 mx-auto mb-4 w-full max-w-[330px]"
        >
          <svg
            viewBox="0 0 360 155"
            className="w-full h-auto drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)]"
            role="img"
            aria-label="Animated 3D courier delivery truck"
          >
            <defs>
              <linearGradient id="truckBody" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#1E3A8A" />
              </linearGradient>
              <linearGradient id="truckRoof" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="100%" stopColor="#3B82F6" />
              </linearGradient>
              <linearGradient id="cabBody" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </linearGradient>
            </defs>

            {/* 3D Cargo Box Isometric Depth */}
            <polygon points="36,34 62,20 228,20 204,34" fill="url(#truckRoof)" />
            <polygon points="204,34 228,20 228,104 204,116" fill="#172554" />
            <rect x="36" y="34" width="168" height="82" rx="6" fill="url(#truckBody)" />

            {/* Orange Accent Stripe & Brand Mark */}
            <rect x="36" y="88" width="168" height="10" fill="#F97316" />
            <text
              x="54"
              y="68"
              fill="#FFFFFF"
              fontFamily="Outfit, sans-serif"
              fontWeight="700"
              fontSize="17"
              letterSpacing="0.5"
            >
              SWIFTSHIP PRO
            </text>
            <text
              x="54"
              y="81"
              fill="#BFDBFE"
              fontFamily="JetBrains Mono, monospace"
              fontSize="8.5"
            >
              EXPRESS LOGISTICS
            </text>

            {/* Cab (3D Perspective) */}
            <polygon points="208,48 228,36 276,36 296,62 296,116 208,116" fill="url(#cabBody)" />
            <polygon points="228,36 276,36 258,48 208,48" fill="#E2E8F0" />
            <polygon points="234,52 276,52 288,74 234,74" fill="#0F172A" />
            <polygon points="240,55 256,55 248,71 238,71" fill="#38BDF8" opacity="0.35" />

            {/* Headlight Beam */}
            <polygon points="296,94 352,82 352,118 296,108" fill="#FBBF24" opacity="0.16" />
            <rect x="290" y="92" width="7" height="10" rx="2" fill="#F59E0B" />

            {/* Chassis */}
            <rect x="32" y="114" width="268" height="9" rx="3" fill="#0F172A" />

            {/* Rear Wheel */}
            <g transform="translate(88, 124)">
              <circle r="19" fill="#0F172A" />
              <circle r="12" fill="#334155" />
              <motion.g
                animate={{ rotate: 360 }}
                transition={{ duration: active.roadDuration * 0.75, repeat: Infinity, ease: 'linear' }}
              >
                <rect x="-2" y="-10" width="4" height="20" rx="1" fill="#94A3B8" />
                <rect x="-10" y="-2" width="20" height="4" rx="1" fill="#94A3B8" />
              </motion.g>
              <circle r="4" fill="#F97316" />
            </g>

            {/* Front Wheel */}
            <g transform="translate(248, 124)">
              <circle r="19" fill="#0F172A" />
              <circle r="12" fill="#334155" />
              <motion.g
                animate={{ rotate: 360 }}
                transition={{ duration: active.roadDuration * 0.75, repeat: Infinity, ease: 'linear' }}
              >
                <rect x="-2" y="-10" width="4" height="20" rx="1" fill="#94A3B8" />
                <rect x="-10" y="-2" width="20" height="4" rx="1" fill="#94A3B8" />
              </motion.g>
              <circle r="4" fill="#F97316" />
            </g>
          </svg>
        </motion.div>

        {/* Moving Asphalt Road Strip */}
        <div className="relative h-7 w-full overflow-hidden rounded-lg bg-[#090F24] border border-white/10">
          <motion.div
            key={active.roadDuration}
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: active.roadDuration, repeat: Infinity, ease: 'linear' }}
            className="flex h-full w-[200%] items-center gap-8 px-4"
          >
            {Array.from({ length: 16 }).map((_, idx) => (
              <div key={idx} className="h-1 w-10 shrink-0 rounded-full bg-orange-400/75" />
            ))}
          </motion.div>
        </div>
      </div>

      {/* Corridor Progress Bar */}
      <div className="relative z-10 mt-3.5 flex items-center gap-3 text-[11px] text-slate-300">
        <span className="font-mono text-slate-400">CORRIDOR PROGRESS</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${active.progressPct}%` }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="h-full rounded-full bg-gradient-to-r from-blue-500 to-orange-400"
          />
        </div>
        <span className="font-mono font-semibold text-white tabular-nums">{active.progressPct}%</span>
      </div>
    </div>
  );
}

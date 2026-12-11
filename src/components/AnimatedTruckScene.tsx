import { motion } from 'motion/react';
import { Package, ShieldCheck, Navigation } from 'lucide-react';

export function AnimatedTruckScene() {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#0F1B3D] via-[#0B132B] to-[#081024] p-6 sm:p-8">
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

      {/* Top Route Readout */}
      <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2.5 text-xs font-medium text-blue-200">
          <Navigation className="h-4 w-4 text-orange-400" />
          <span>San Francisco Hub</span>
          <span aria-hidden="true" className="text-slate-400">
            ·
          </span>
          <span className="text-white">Seattle Metro Corridor</span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-xs text-slate-300 tabular-nums">
          <ShieldCheck className="h-3.5 w-3.5 text-blue-400" />
          <span>Express Fleet</span>
        </div>
      </div>

      {/* Floating 3D-style Parcel Cards + Isometric Courier Truck */}
      <div className="relative z-10 mt-6 h-56 sm:h-64 flex flex-col justify-end">
        {/* Floating parcel 1 */}
        <motion.div
          animate={{ y: [0, -8, 0], rotate: [-1.5, 1.5, -1.5] }}
          transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-3 top-2 z-20 flex items-center gap-3 rounded-xl border border-white/15 bg-[#162447]/95 px-3.5 py-2.5 shadow-lg"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/20 text-orange-400">
            <Package className="h-4 w-4" />
          </div>
          <div>
            <p className="font-mono text-xs font-medium text-white tabular-nums">SWF-849201</p>
            <p className="text-[11px] text-blue-200/80">Priority Air · 6.4 kg</p>
          </div>
        </motion.div>

        {/* Floating parcel 2 */}
        <motion.div
          animate={{ y: [0, 7, 0], rotate: [1, -1, 1] }}
          transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
          className="absolute right-3 top-6 z-20 hidden sm:flex items-center gap-2.5 rounded-xl border border-blue-400/25 bg-[#142244]/95 px-3 py-2 shadow-lg"
        >
          <div className="h-2.5 w-2.5 rounded-sm bg-orange-400" />
          <span className="font-mono text-xs text-blue-100 tabular-nums">ETA 11:40 AM</span>
        </motion.div>

        {/* Animated 3D-Perspective Delivery Truck SVG */}
        <motion.div
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          className="relative z-10 mx-auto mb-5 w-full max-w-[340px]"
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
            {/* Windshield */}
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
                transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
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
                transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
              >
                <rect x="-2" y="-10" width="4" height="20" rx="1" fill="#94A3B8" />
                <rect x="-10" y="-2" width="20" height="4" rx="1" fill="#94A3B8" />
              </motion.g>
              <circle r="4" fill="#F97316" />
            </g>
          </svg>
        </motion.div>

        {/* Moving Asphalt Road Strip */}
        <div className="relative h-8 w-full overflow-hidden rounded-lg bg-[#090F24] border border-white/10">
          <motion.div
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
            className="flex h-full w-[200%] items-center gap-8 px-4"
          >
            {Array.from({ length: 16 }).map((_, idx) => (
              <div key={idx} className="h-1 w-10 shrink-0 rounded-full bg-orange-400/75" />
            ))}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

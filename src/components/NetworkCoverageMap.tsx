import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Plane, Radio, Truck, Zap } from 'lucide-react';
import { useState } from 'react';

interface HubNode {
  id: string;
  code: string;
  city: string;
  region: string;
  x: number;
  y: number;
  activeVans: number;
  dailyCapacity: string;
  nextDeparture: string;
  cutoff: string;
  sla: string;
}

const HUBS: HubNode[] = [
  {
    id: 'sea',
    code: 'SEA',
    city: 'Seattle, WA',
    region: 'Pacific Northwest Gateway',
    x: 105,
    y: 56,
    activeVans: 22,
    dailyCapacity: '14,200 parcels',
    nextDeparture: '14 min',
    cutoff: '7:30 PM PST',
    sla: '99.5%',
  },
  {
    id: 'sfo',
    code: 'SFO',
    city: 'San Francisco, CA',
    region: 'Bay Area Central Terminal',
    x: 86,
    y: 158,
    activeVans: 38,
    dailyCapacity: '28,500 parcels',
    nextDeparture: '08 min',
    cutoff: '8:00 PM PST',
    sla: '99.7%',
  },
  {
    id: 'den',
    code: 'DEN',
    city: 'Denver, CO',
    region: 'Mountain Automated Sortation',
    x: 248,
    y: 154,
    activeVans: 19,
    dailyCapacity: '19,400 parcels',
    nextDeparture: '27 min',
    cutoff: '7:00 PM MST',
    sla: '99.3%',
  },
  {
    id: 'aus',
    code: 'AUS',
    city: 'Austin, TX',
    region: 'South Central EV Depot',
    x: 295,
    y: 248,
    activeVans: 24,
    dailyCapacity: '16,800 parcels',
    nextDeparture: '19 min',
    cutoff: '7:45 PM CST',
    sla: '99.4%',
  },
  {
    id: 'chi',
    code: 'ORD',
    city: 'Chicago, IL',
    region: 'Midwest Rail-Air Superhub',
    x: 410,
    y: 122,
    activeVans: 44,
    dailyCapacity: '34,000 parcels',
    nextDeparture: '11 min',
    cutoff: '8:15 PM CST',
    sla: '99.6%',
  },
  {
    id: 'atl',
    code: 'ATL',
    city: 'Atlanta, GA',
    region: 'Southeast Air Corridor',
    x: 448,
    y: 220,
    activeVans: 31,
    dailyCapacity: '23,100 parcels',
    nextDeparture: '16 min',
    cutoff: '8:00 PM EST',
    sla: '99.5%',
  },
  {
    id: 'nyc',
    code: 'JFK',
    city: 'New York, NY',
    region: 'Atlantic Metro Flagship',
    x: 540,
    y: 118,
    activeVans: 52,
    dailyCapacity: '41,200 parcels',
    nextDeparture: '05 min',
    cutoff: '9:00 PM EST',
    sla: '99.8%',
  },
  {
    id: 'bos',
    code: 'BOS',
    city: 'Boston, MA',
    region: 'New England Express Hub',
    x: 568,
    y: 84,
    activeVans: 21,
    dailyCapacity: '13,900 parcels',
    nextDeparture: '21 min',
    cutoff: '8:00 PM EST',
    sla: '99.4%',
  },
];

const CORRIDOR_PATHS: { from: string; to: string; d: string }[] = [
  { from: 'sfo', to: 'sea', d: 'M86,158 Q72,106 105,56' },
  { from: 'sfo', to: 'den', d: 'M86,158 Q166,125 248,154' },
  { from: 'den', to: 'chi', d: 'M248,154 Q326,112 410,122' },
  { from: 'aus', to: 'den', d: 'M295,248 Q254,200 248,154' },
  { from: 'aus', to: 'atl', d: 'M295,248 Q372,216 448,220' },
  { from: 'chi', to: 'nyc', d: 'M410,122 Q475,92 540,118' },
  { from: 'atl', to: 'nyc', d: 'M448,220 Q512,175 540,118' },
  { from: 'nyc', to: 'bos', d: 'M540,118 Q556,100 568,84' },
];

export function NetworkCoverageMap({ onBookPickup }: { onBookPickup: () => void }) {
  const [selectedHubId, setSelectedHubId] = useState<string>('sfo');
  const activeHub = HUBS.find((h) => h.id === selectedHubId) ?? HUBS[1];

  return (
    <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0B132B] text-white shadow-xl">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Interactive SVG Network Map */}
        <div className="relative overflow-hidden p-6 sm:p-8 lg:col-span-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 30% 40%, rgba(37,99,235,0.4), transparent 55%), radial-gradient(circle at 75% 55%, rgba(249,115,22,0.22), transparent 50%)',
            }}
          />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-orange-400 uppercase">
                <Radio className="h-3.5 w-3.5 animate-pulse" />
                <span>Interactive Hub &amp; Air Corridor Mesh</span>
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
                Click any hub to inspect live dispatch telemetry
              </h3>
            </div>
            <span className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs text-blue-200">
              8 Core Hubs · 42 Spokes
            </span>
          </div>

          <div className="relative z-10 mt-6 rounded-xl border border-white/10 bg-[#080F23]/90 p-3 sm:p-4">
            <svg
              viewBox="0 0 640 300"
              className="w-full h-auto"
              role="img"
              aria-label="Interactive SwiftShip Pro nationwide logistics hub map"
            >
              {/* Grid lines */}
              <defs>
                <pattern id="netGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                  <path
                    d="M 32 0 L 0 0 0 32"
                    fill="none"
                    stroke="rgba(148,163,184,0.08)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="640" height="300" fill="url(#netGrid)" />

              {/* Stylized continental outline */}
              <path
                d="M74,48 L145,42 L260,52 L420,58 L515,64 L592,72 L578,125 L548,155 L505,212 L475,260 L442,248 L360,256 L305,274 L252,258 L190,235 L105,205 L66,154 L76,94 Z"
                fill="rgba(30,58,138,0.16)"
                stroke="rgba(96,165,250,0.2)"
                strokeWidth="1.2"
              />

              {/* Animated Route Arcs */}
              {CORRIDOR_PATHS.map((arc, idx) => {
                const highlighted = arc.from === activeHub.id || arc.to === activeHub.id;
                return (
                  <g key={`${arc.from}-${arc.to}`}>
                    <path
                      d={arc.d}
                      fill="none"
                      stroke={highlighted ? 'rgba(249,115,22,0.7)' : 'rgba(59,130,246,0.28)'}
                      strokeWidth={highlighted ? 2.2 : 1.4}
                      strokeDasharray={highlighted ? 'none' : '4 4'}
                    />
                    <motion.path
                      d={arc.d}
                      fill="none"
                      stroke={highlighted ? '#FB923C' : '#60A5FA'}
                      strokeWidth={highlighted ? 2.5 : 1.5}
                      strokeLinecap="round"
                      initial={{ pathLength: 0.25, pathOffset: 0 }}
                      animate={{ pathOffset: [0, 1] }}
                      transition={{
                        duration: highlighted ? 2.1 : 3.4,
                        repeat: Infinity,
                        ease: 'linear',
                        delay: idx * 0.25,
                      }}
                    />
                  </g>
                );
              })}

              {/* Hub Nodes */}
              {HUBS.map((hub) => {
                const isSelected = hub.id === activeHub.id;
                return (
                  <g
                    key={hub.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedHubId(hub.id)}
                  >
                    {isSelected && (
                      <motion.circle
                        cx={hub.x}
                        cy={hub.y}
                        r={16}
                        fill="rgba(249,115,22,0.18)"
                        animate={{ r: [12, 20, 12], opacity: [0.65, 0.15, 0.65] }}
                        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                      />
                    )}
                    <circle
                      cx={hub.x}
                      cy={hub.y}
                      r={isSelected ? 7.5 : 5.5}
                      fill={isSelected ? '#F97316' : '#3B82F6'}
                      stroke="#FFFFFF"
                      strokeWidth={isSelected ? 2 : 1.5}
                    />
                    <text
                      x={hub.x}
                      y={hub.y - 12}
                      textAnchor="middle"
                      fill={isSelected ? '#FDBA74' : '#CBD5E1'}
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight={isSelected ? '700' : '500'}
                      fontSize="10"
                    >
                      {hub.code}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Quick Hub Pills */}
          <div className="relative z-10 mt-4 flex flex-wrap gap-1.5">
            {HUBS.map((hub) => {
              const active = hub.id === activeHub.id;
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => setSelectedHubId(hub.id)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-xs transition-colors ${
                    active
                      ? 'bg-orange-500 text-white font-semibold'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {hub.code}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Selected Hub Telemetry Card */}
        <div className="flex flex-col justify-between border-t border-white/10 bg-[#101A38] p-6 sm:p-8 lg:col-span-4 lg:border-l lg:border-t-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeHub.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-orange-500/20 px-2.5 py-1 font-mono text-xs font-semibold text-orange-300">
                  HUB {activeHub.code}
                </span>
                <h4 className="mt-3 font-display text-2xl font-bold text-white">
                  {activeHub.city}
                </h4>
                <p className="text-xs text-slate-400">{activeHub.region}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Truck className="h-3.5 w-3.5 text-blue-400" />
                    <span>Active Fleet</span>
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                    {activeHub.activeVans} EV Vans
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Zap className="h-3.5 w-3.5 text-orange-400" />
                    <span>On-Time SLA</span>
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-300 tabular-nums">
                    {activeHub.sla}
                  </p>
                </div>
              </div>

              <dl className="space-y-2.5 border-t border-white/10 pt-4 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Daily Sortation</dt>
                  <dd className="font-mono text-white">{activeHub.dailyCapacity}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Next Air Linehaul</dt>
                  <dd className="font-mono text-orange-300">In {activeHub.nextDeparture}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Same-Day Cut-off</dt>
                  <dd className="font-mono text-blue-200">{activeHub.cutoff}</dd>
                </div>
              </dl>
            </motion.div>
          </AnimatePresence>

          <button
            type="button"
            onClick={onBookPickup}
            className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#0B132B] transition-colors hover:bg-orange-500 hover:text-white"
          >
            <Plane className="h-4 w-4" />
            <span>Dispatch from {activeHub.code}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Calculator,
  Command,
  KeyRound,
  MapPin,
  PackageSearch,
  PlusCircle,
  Search,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onTrackSubmit: (trackingId: string) => void;
}

const SAMPLE_SHIPMENTS = [
  { id: 'SWF-849201', route: 'San Francisco → Seattle', status: 'Out for Delivery' },
  { id: 'SWF-731044', route: 'New York → Boston', status: 'Delivered' },
  { id: 'SWF-558912', route: 'San Francisco → Chicago', status: 'In Transit' },
  { id: 'SWF-602190', route: 'Austin → Denver', status: 'Booking Confirmed' },
];

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onTrackSubmit,
}: CommandPaletteProps) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const actions = useMemo(() => {
    const portalView: AppView =
      user?.role === 'admin'
        ? 'admin-dashboard'
        : user?.role === 'staff'
          ? 'staff-dashboard'
          : 'customer-dashboard';

    return [
      {
        id: 'book',
        label: 'Book a New Courier Pickup',
        hint: 'Instant quote & dispatch',
        icon: PlusCircle,
        run: () => onNavigate('book'),
      },
      {
        id: 'rate-sim',
        label: 'Open Interactive Rate Simulator',
        hint: 'Landing page calculator',
        icon: Calculator,
        run: () => onNavigate('home', 'rate-simulator'),
      },
      {
        id: 'network',
        label: 'Explore Live Hub Network Map',
        hint: '42 regional hubs',
        icon: MapPin,
        run: () => onNavigate('home', 'network-map'),
      },
      {
        id: 'track',
        label: 'Open Live Parcel Tracker',
        hint: 'Search any SWF-XXXXXX ID',
        icon: PackageSearch,
        run: () => onNavigate('track'),
      },
      {
        id: 'portal',
        label: user ? `Open ${user.role.toUpperCase()} Portal` : 'Sign In / Create Account',
        hint: user ? `Signed in as ${user.name}` : 'Customer, Fleet Staff & Admin',
        icon: user?.role === 'admin' ? ShieldCheck : user?.role === 'staff' ? Truck : KeyRound,
        run: () => onNavigate(user ? portalView : 'auth'),
      },
    ];
  }, [user, onNavigate]);

  const trimmed = query.trim();
  const upper = trimmed.toUpperCase();
  const looksLikeTracking = /^SWF-?\d{3,}$/i.test(trimmed);

  const filteredActions = actions.filter(
    (a) =>
      !trimmed ||
      a.label.toLowerCase().includes(trimmed.toLowerCase()) ||
      a.hint.toLowerCase().includes(trimmed.toLowerCase()),
  );

  const filteredShipments = SAMPLE_SHIPMENTS.filter(
    (s) =>
      !trimmed ||
      s.id.includes(upper) ||
      s.route.toLowerCase().includes(trimmed.toLowerCase()) ||
      s.status.toLowerCase().includes(trimmed.toLowerCase()),
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (looksLikeTracking) {
      const normalized = upper.startsWith('SWF-') ? upper : `SWF-${upper.replace(/^SWF/i, '')}`;
      onTrackSubmit(normalized);
      onClose();
      return;
    }
    if (filteredShipments.length === 1 && upper.startsWith('SWF')) {
      onTrackSubmit(filteredShipments[0].id);
      onClose();
      return;
    }
    if (filteredActions.length > 0) {
      filteredActions[0].run();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 px-4 pt-20 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <form onSubmit={handleSubmit} className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5">
              <Search className="h-4.5 w-4.5 shrink-0 text-blue-600" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a tracking ID (SWF-849201) or jump to an action..."
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close command palette"
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            <div className="max-h-96 overflow-y-auto p-3 space-y-4">
              {looksLikeTracking && (
                <button
                  type="button"
                  onClick={() => {
                    const normalized = upper.startsWith('SWF-')
                      ? upper
                      : `SWF-${upper.replace(/^SWF/i, '')}`;
                    onTrackSubmit(normalized);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-left transition-colors hover:bg-orange-100"
                >
                  <div className="flex items-center gap-3">
                    <PackageSearch className="h-4.5 w-4.5 text-orange-600" />
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        Track shipment <span className="font-mono text-orange-700">{upper}</span>
                      </p>
                      <p className="text-[11px] text-slate-500">Press Enter to open live timeline</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-orange-600" />
                </button>
              )}

              {filteredActions.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Quick Actions
                  </p>
                  <div className="space-y-1">
                    {filteredActions.map((action) => {
                      const Icon = action.icon;
                      return (
                        <button
                          key={action.id}
                          type="button"
                          onClick={() => {
                            action.run();
                            onClose();
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-100"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                              <Icon className="h-4 w-4 text-blue-700" />
                            </span>
                            <div>
                              <p className="text-sm font-medium text-slate-900">{action.label}</p>
                              <p className="text-xs text-slate-500">{action.hint}</p>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-slate-400" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredShipments.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    Active Sample Tracking IDs
                  </p>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {filteredShipments.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          onTrackSubmit(s.id);
                          onClose();
                        }}
                        className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50"
                      >
                        <div>
                          <p className="font-mono text-xs font-semibold text-blue-700">{s.id}</p>
                          <p className="text-[11px] text-slate-500">{s.route}</p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                          {s.status}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <Command className="h-3.5 w-3.5" />
                <span>Press Ctrl+K / Cmd+K anytime</span>
              </span>
              <span>ESC to close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

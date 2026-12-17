import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import {
  ArrowRight,
  Calculator,
  Command,
  KeyRound,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Package2,
  PackageSearch,
  PlusCircle,
  Search,
  ShieldCheck,
  Sun,
  Truck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { AppView } from '../types';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onTrackSubmit: (trackingId: string) => void;
  onOpenCommandPalette: () => void;
}

interface SearchSuggestion {
  id: string;
  label: string;
  sublabel: string;
  badge?: string;
  kind: 'track' | 'action';
  run: () => void;
}

const SAMPLE_SHIPMENTS = [
  { id: 'SWF-849201', route: 'San Francisco → Seattle', status: 'Out for Delivery' },
  { id: 'SWF-731044', route: 'New York → Boston', status: 'Delivered' },
  { id: 'SWF-558912', route: 'San Francisco → Chicago', status: 'In Transit' },
  { id: 'SWF-602190', route: 'Austin → Denver', status: 'Confirmed' },
];

export function Navbar({
  currentView,
  onNavigate,
  onTrackSubmit,
  onOpenCommandPalette,
}: NavbarProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  const dashboardView: AppView =
    user?.role === 'admin'
      ? 'admin-dashboard'
      : user?.role === 'staff'
        ? 'staff-dashboard'
        : 'customer-dashboard';

  const handleNav = (view: AppView, sectionId?: string) => {
    setMobileOpen(false);
    setSearchFocused(false);
    onNavigate(view, sectionId);
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const navItems: {
    id: string;
    label: string;
    view: AppView;
    sectionId?: string;
    isActive: boolean;
  }[] = [
    { id: 'track', label: 'Track', view: 'track', isActive: currentView === 'track' },
    { id: 'services', label: 'Services', view: 'home', sectionId: 'services', isActive: false },
    {
      id: 'rate-sim',
      label: 'Rates',
      view: 'home',
      sectionId: 'rate-simulator',
      isActive: false,
    },
    { id: 'network', label: 'Hubs', view: 'home', sectionId: 'network-map', isActive: false },
    { id: 'book', label: 'Book', view: 'book', isActive: currentView === 'book' },
  ];

  const suggestions = useMemo<SearchSuggestion[]>(() => {
    const trimmed = searchQuery.trim();
    const lower = trimmed.toLowerCase();
    const upper = trimmed.toUpperCase();
    const list: SearchSuggestion[] = [];

    if (/^SWF-?\d{3,}$/i.test(trimmed)) {
      const normalized = upper.startsWith('SWF-') ? upper : `SWF-${upper.replace(/^SWF/i, '')}`;
      list.push({
        id: `track-direct-${normalized}`,
        label: `Track ${normalized}`,
        sublabel: 'Open live shipment timeline & checkpoints',
        badge: 'Live Track',
        kind: 'track',
        run: () => {
          setSearchFocused(false);
          onTrackSubmit(normalized);
        },
      });
    }

    for (const s of SAMPLE_SHIPMENTS) {
      if (
        !trimmed ||
        s.id.includes(upper) ||
        s.route.toLowerCase().includes(lower) ||
        s.status.toLowerCase().includes(lower)
      ) {
        list.push({
          id: `sample-${s.id}`,
          label: s.id,
          sublabel: s.route,
          badge: s.status,
          kind: 'track',
          run: () => {
            setSearchQuery(s.id);
            setSearchFocused(false);
            onTrackSubmit(s.id);
          },
        });
      }
    }

    const staticActions: SearchSuggestion[] = [
      {
        id: 'act-rate',
        label: 'Instant Rate Simulator',
        sublabel: 'Calculate parcel weight, priority & insurance quote',
        badge: 'Tool',
        kind: 'action',
        run: () => handleNav('home', 'rate-simulator'),
      },
      {
        id: 'act-book',
        label: 'Book New Courier Pickup',
        sublabel: 'Schedule doorstep dispatch in under a minute',
        badge: 'Dispatch',
        kind: 'action',
        run: () => handleNav('book'),
      },
      {
        id: 'act-hubs',
        label: 'Live Network Hub Map',
        sublabel: 'Inspect SFO, JFK, ORD, SEA, AUS & ATL hubs',
        badge: '42 Hubs',
        kind: 'action',
        run: () => handleNav('home', 'network-map'),
      },
      {
        id: 'act-auth',
        label: user ? `Open ${user.role} Portal` : 'Sign In / Create Account',
        sublabel: user ? `Signed in as ${user.name}` : 'Customer, Fleet Staff & Admin workspaces',
        badge: 'Portal',
        kind: 'action',
        run: () => handleNav(user ? dashboardView : 'auth'),
      },
    ];

    for (const act of staticActions) {
      if (
        !trimmed ||
        act.label.toLowerCase().includes(lower) ||
        act.sublabel.toLowerCase().includes(lower)
      ) {
        list.push(act);
      }
    }

    return list.slice(0, 7);
  }, [searchQuery, user, dashboardView, onTrackSubmit]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      suggestions[activeIndex].run();
      return;
    }
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchFocused(true);
      return;
    }
    const upper = trimmed.toUpperCase();
    if (/^SWF-?\d{3,}$/i.test(trimmed)) {
      const normalized = upper.startsWith('SWF-') ? upper : `SWF-${upper.replace(/^SWF/i, '')}`;
      setSearchFocused(false);
      onTrackSubmit(normalized);
      return;
    }
    if (suggestions.length > 0) {
      suggestions[0].run();
    }
  };

  const handleSearchKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (!searchFocused && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setSearchFocused(true);
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1 < suggestions.length ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 >= 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Escape') {
      setSearchFocused(false);
      inputRef.current?.blur();
    }
  };

  const renderSuggestionIcon = (item: SearchSuggestion) => {
    if (item.kind === 'track') return <PackageSearch className="h-4 w-4 text-orange-500" />;
    if (item.id === 'act-rate') return <Calculator className="h-4 w-4 text-blue-600" />;
    if (item.id === 'act-book') return <PlusCircle className="h-4 w-4 text-emerald-600" />;
    if (item.id === 'act-hubs') return <MapPin className="h-4 w-4 text-blue-600" />;
    if (user?.role === 'admin') return <ShieldCheck className="h-4 w-4 text-slate-700" />;
    if (user?.role === 'staff') return <Truck className="h-4 w-4 text-slate-700" />;
    return <KeyRound className="h-4 w-4 text-slate-700" />;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-[#fafaf9]/85 backdrop-blur-xl transition-colors duration-300 dark:border-zinc-800/80 dark:bg-zinc-950/85">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
        <div className="flex h-16 items-center justify-between gap-3 lg:gap-5">
          {/* Zone 1: Brand Wordmark */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-md"
          >
            <span className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-900 text-teal-400 shadow-xs dark:bg-teal-950 dark:border dark:border-teal-800/60">
              <Package2 className="h-4.5 w-4.5" />
              <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-teal-500 border border-white dark:border-zinc-950" />
              </span>
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              SwiftShip <span className="font-medium text-teal-700 dark:text-teal-400">Pro</span>
            </span>
          </motion.button>

          {/* Zone 2: Google-Style Rounded Search Bar */}
          <div ref={searchContainerRef} className="relative hidden md:block flex-1 max-w-md lg:max-w-lg">
            <form
              onSubmit={handleSearchSubmit}
              className={`flex h-10 items-center gap-2.5 rounded-full border bg-white px-3.5 transition-all ${
                searchFocused
                  ? 'border-blue-500 shadow-md ring-4 ring-blue-500/10'
                  : 'border-slate-200 shadow-xs hover:border-slate-300 hover:shadow-sm'
              }`}
            >
              <Search
                className={`h-4 w-4 shrink-0 transition-colors ${
                  searchFocused ? 'text-blue-600' : 'text-slate-400'
                }`}
              />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onFocus={() => {
                  setSearchFocused(true);
                  setActiveIndex(-1);
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                  setActiveIndex(-1);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search SwiftShip tracking ID, hubs, or rates..."
                aria-label="Search tracking ID, hubs, or services"
                className="w-full bg-transparent text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />

              <AnimatePresence>
                {searchQuery && (
                  <motion.button
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveIndex(-1);
                      inputRef.current?.focus();
                    }}
                    className="rounded-full p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </motion.button>
                )}
              </AnimatePresence>

              <span className="h-4 w-px bg-slate-200 shrink-0" />

              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Open Command Palette (Ctrl+K)"
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600 transition-colors hover:bg-blue-50 hover:text-blue-700 shrink-0"
              >
                <Command className="h-2.5 w-2.5" />
                <span>K</span>
              </button>
            </form>

            {/* Google-Style Live Suggestions Dropdown */}
            <AnimatePresence>
              {searchFocused && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
                >
                  <div className="px-2.5 pb-1.5 pt-1 flex items-center justify-between text-[11px] font-medium text-slate-400">
                    <span>
                      {searchQuery.trim() ? 'Matching results' : 'Quick track & destinations'}
                    </span>
                    <span className="font-mono text-[10px]">↑↓ · Enter</span>
                  </div>

                  {suggestions.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-slate-500">
                      No direct matches. Enter a full ID like{' '}
                      <span className="font-mono font-semibold text-blue-700">SWF-849201</span>.
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      {suggestions.map((item, idx) => {
                        const highlighted = idx === activeIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={item.run}
                            className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                              highlighted ? 'bg-blue-50/90' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100">
                                {renderSuggestionIcon(item)}
                              </span>
                              <div className="min-w-0">
                                <p
                                  className={`truncate text-xs font-semibold text-slate-900 ${
                                    item.kind === 'track' ? 'font-mono' : ''
                                  }`}
                                >
                                  {item.label}
                                </p>
                                <p className="truncate text-[11px] text-slate-500">
                                  {item.sublabel}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {item.badge && (
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                  {item.badge}
                                </span>
                              )}
                              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Zone 3: Nav Links + Portal CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <nav className="hidden xl:flex items-center gap-0.5 text-sm font-medium text-slate-600 mr-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.view, item.sectionId)}
                  className={`relative rounded-lg px-3 py-1.5 whitespace-nowrap shrink-0 transition-colors hover:text-teal-700 dark:hover:text-teal-300 ${
                    item.isActive ? 'text-teal-800 dark:text-teal-300 font-semibold' : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {item.isActive && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-teal-50/90 border border-teal-200/70 dark:bg-teal-950/60 dark:border-teal-800/60"
                    />
                  )}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleNav(user ? dashboardView : 'auth')}
              className="hidden md:inline-flex items-center justify-center rounded-full bg-zinc-900 px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              {user
                ? `${user.role === 'admin' ? 'Admin' : user.role === 'staff' ? 'Fleet' : 'Customer'} Portal`
                : 'Sign In'}
            </motion.button>

            {user && (
              <button
                type="button"
                onClick={() => {
                  logout();
                  handleNav('home');
                }}
                aria-label="Sign out"
                title="Sign out"
                className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 xl:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Google-Style Search Bar Row */}
        <div className="pb-2.5 md:hidden">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="flex h-10 w-full items-center justify-between gap-2 rounded-full border border-slate-200 bg-white px-3.5 text-left shadow-xs transition-shadow hover:shadow-sm"
          >
            <span className="flex items-center gap-2.5 text-xs text-slate-500">
              <Search className="h-4 w-4 text-blue-600" />
              <span>Search tracking ID, hubs, or rates...</span>
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-500">
              Search
            </span>
          </button>
        </div>
      </div>

      {/* Scroll Progress Indicator */}
      <motion.div
        style={{ scaleX }}
        className="h-[2px] w-full origin-left bg-gradient-to-r from-teal-600 via-emerald-500 to-zinc-700"
      />

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-slate-200 bg-white xl:hidden"
          >
            <div className="flex flex-col gap-1.5 px-4 py-4">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.view, item.sectionId)}
                  className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium hover:bg-slate-50 ${
                    item.isActive ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleNav(user ? dashboardView : 'auth')}
                className="mt-2 rounded-lg bg-[#0B132B] px-4 py-2.5 text-center text-sm font-medium text-white"
              >
                {user ? 'Open Portal' : 'Sign In / Register'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

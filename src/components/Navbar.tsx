import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { Command, Menu, Package2, Search, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onOpenCommandPalette: () => void;
}

export function Navbar({ currentView, onNavigate, onOpenCommandPalette }: NavbarProps) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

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
    onNavigate(view, sectionId);
  };

  const navItems: {
    id: string;
    label: string;
    view: AppView;
    sectionId?: string;
    isActive: boolean;
  }[] = [
    { id: 'track', label: 'Track Parcel', view: 'track', isActive: currentView === 'track' },
    { id: 'services', label: 'Services', view: 'home', sectionId: 'services', isActive: false },
    {
      id: 'rate-sim',
      label: 'Rate Simulator',
      view: 'home',
      sectionId: 'rate-simulator',
      isActive: false,
    },
    { id: 'network', label: 'Hub Network', view: 'home', sectionId: 'network-map', isActive: false },
    { id: 'book', label: 'Book Courier', view: 'book', isActive: currentView === 'book' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark with subtle animated hover */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
        >
          <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B132B] text-orange-400 shadow-sm">
            <Package2 className="h-4.5 w-4.5" />
            <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-orange-500 border border-white" />
            </span>
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            SwiftShip Pro
          </span>
        </motion.button>

        {/* Zone 2: Nav Links */}
        <nav className="hidden lg:flex items-center gap-1 text-sm font-medium text-slate-600">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.view, item.sectionId)}
              className={`relative rounded-lg px-3 py-1.5 whitespace-nowrap shrink-0 transition-colors hover:text-blue-700 ${
                item.isActive ? 'text-blue-700 font-semibold' : ''
              }`}
            >
              {item.isActive && (
                <motion.span
                  layoutId="navbar-active-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 -z-10 rounded-lg bg-blue-50 border border-blue-200/70"
                />
              )}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Zone 3: Quick Search (Ctrl+K) + Portal / Sign In Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-blue-300 hover:bg-white hover:text-slate-900"
          >
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <span>Quick Track</span>
            <kbd className="hidden md:inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
              <Command className="h-2.5 w-2.5" />K
            </kbd>
          </button>

          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleNav(user ? dashboardView : 'auth')}
            className="hidden md:inline-flex items-center justify-center rounded-lg bg-[#0B132B] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {user
              ? `${user.role === 'admin' ? 'Admin' : user.role === 'staff' ? 'Fleet' : 'Customer'} Portal`
              : 'Sign In'}
          </motion.button>

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Scroll Progress Indicator */}
      <motion.div
        style={{ scaleX }}
        className="h-[2px] w-full origin-left bg-gradient-to-r from-blue-600 via-orange-500 to-blue-500"
      />

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-slate-200 bg-white lg:hidden"
          >
            <div className="flex flex-col gap-1.5 px-4 py-4">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenCommandPalette();
                }}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-sm font-medium text-slate-700"
              >
                <span className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-blue-600" />
                  <span>Quick Track / Search</span>
                </span>
                <span className="font-mono text-xs text-slate-400">Ctrl+K</span>
              </button>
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

import { Menu, Package2, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
}

export function Navbar({ currentView, onNavigate }: NavbarProps) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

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

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B132B] text-orange-400">
            <Package2 className="h-4.5 w-4.5" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            SwiftShip Pro
          </span>
        </button>

        {/* Zone 2: Concise Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => handleNav('track')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-blue-700 ${
              currentView === 'track' ? 'text-blue-700 font-semibold' : ''
            }`}
          >
            Track Parcel
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', 'services')}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-700"
          >
            Services
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', 'how-it-works')}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-blue-700"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => handleNav('book')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-blue-700 ${
              currentView === 'book' ? 'text-blue-700 font-semibold' : ''
            }`}
          >
            Book Courier
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(user ? dashboardView : 'auth')}
            className="hidden md:inline-flex items-center justify-center rounded-lg bg-[#0B132B] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {user ? `${user.role === 'admin' ? 'Admin' : user.role === 'staff' ? 'Fleet' : 'Customer'} Portal` : 'Sign In'}
          </button>

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleNav('track')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Track Parcel
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', 'services')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', 'how-it-works')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => handleNav('book')}
              className="rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Book Courier
            </button>
            <button
              type="button"
              onClick={() => handleNav(user ? dashboardView : 'auth')}
              className="mt-2 rounded-lg bg-[#0B132B] px-4 py-2.5 text-center text-sm font-medium text-white"
            >
              {user ? 'Open Portal' : 'Sign In / Register'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

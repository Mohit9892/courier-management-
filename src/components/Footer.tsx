import { Package2 } from 'lucide-react';
import type { AppView } from '../types';

interface FooterProps {
  onNavigate: (view: AppView, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-zinc-200/80 bg-zinc-950 text-zinc-400 dark:border-zinc-800">
      <div className="w-full px-4 py-12 sm:px-6 lg:px-10 xl:px-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400 border border-teal-500/25">
                <Package2 className="h-4.5 w-4.5" />
              </span>
              <span className="font-display text-lg font-bold tracking-tight text-zinc-100">
                SwiftShip <span className="font-medium text-teal-400">Pro</span>
              </span>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-zinc-400">
              Precision courier dispatch, transparent rate calculation, and end-to-end parcel
              visibility across express air, urban last-mile, and automated sortation hubs.
            </p>
            <p className="text-xs text-zinc-500">
              San Francisco · New York · Austin · Chicago · Seattle
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Track Shipment
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('book')}
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Book a Courier
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'services')}
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Logistics Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'how-it-works')}
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  How It Works
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Operations Portals
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Customer Portal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Delivery Fleet Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Admin Dispatch Console
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} SwiftShip Pro Logistics Inc. All rights reserved.</p>
          <p>dispatch@swiftship.pro · +1 (800) 555-0192</p>
        </div>
      </div>
    </footer>
  );
}

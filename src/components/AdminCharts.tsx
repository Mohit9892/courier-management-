import { motion } from 'motion/react';
import { useState } from 'react';
import type { AdminOverview, ShipmentStatus } from '../types';

const STATUS_COLORS: Record<ShipmentStatus, string> = {
  BOOKING_CONFIRMED: '#2563EB',
  PICKED_UP: '#4F46E5',
  IN_TRANSIT: '#D97706',
  OUT_FOR_DELIVERY: '#F97316',
  DELIVERED: '#16A34A',
  CANCELLED: '#DC2626',
};

export function AdminCharts({ overview }: { overview: AdminOverview }) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const maxCount = Math.max(
    1,
    ...overview.dailyVolume.map((d) => Math.max(d.bookings, d.delivered)),
  );

  const totalBreakdown = Math.max(
    1,
    overview.statusBreakdown.reduce((acc, s) => acc + s.count, 0),
  );

  let cumulativePercent = 0;
  const ringSegments = overview.statusBreakdown
    .filter((s) => s.count > 0)
    .map((s) => {
      const percent = (s.count / totalBreakdown) * 100;
      const start = cumulativePercent;
      cumulativePercent += percent;
      return {
        ...s,
        percent,
        start,
        color: STATUS_COLORS[s.status],
      };
    });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* 7-Day Volume Bar Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              7-Day Dispatch &amp; Delivery Volume
            </h3>
            <p className="text-xs text-slate-500">
              Daily bookings created vs. completed doorstep deliveries
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" />
              Bookings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-orange-500" />
              Delivered
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-7 items-end gap-3 h-52 pt-4">
          {overview.dailyVolume.map((item, idx) => {
            const bookingHeight = Math.max(8, Math.round((item.bookings / maxCount) * 140));
            const deliveredHeight = Math.max(8, Math.round((item.delivered / maxCount) * 140));
            const isHovered = hoveredDay === idx;

            return (
              <div
                key={`${item.day}-${idx}`}
                onMouseEnter={() => setHoveredDay(idx)}
                onMouseLeave={() => setHoveredDay(null)}
                className="relative flex h-full flex-col items-center justify-end gap-2"
              >
                {isHovered && (
                  <div className="absolute -top-2 z-10 whitespace-nowrap rounded-lg bg-[#0B132B] px-2.5 py-1.5 text-[11px] text-white shadow-md">
                    <p className="font-semibold">{item.day}</p>
                    <p className="font-mono tabular-nums">
                      {item.bookings} booked · {item.delivered} delivered
                    </p>
                    <p className="font-mono text-orange-300 tabular-nums">${item.revenue}</p>
                  </div>
                )}

                <div className="flex items-end gap-1.5 w-full justify-center">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: bookingHeight }}
                    transition={{ duration: 0.5, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                    className={`w-3.5 sm:w-4 rounded-t-md transition-opacity ${
                      isHovered ? 'bg-blue-700' : 'bg-blue-600'
                    }`}
                  />
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: deliveredHeight }}
                    transition={{ duration: 0.5, delay: idx * 0.05 + 0.05, ease: [0.16, 1, 0.3, 1] }}
                    className={`w-3.5 sm:w-4 rounded-t-md transition-opacity ${
                      isHovered ? 'bg-orange-600' : 'bg-orange-500'
                    }`}
                  />
                </div>
                <span className="text-xs font-medium text-slate-500">{item.day}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Status Distribution Donut Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
        <div className="border-b border-slate-100 pb-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            Shipment Status Distribution
          </h3>
          <p className="text-xs text-slate-500">Live share across all parcel stages</p>
        </div>

        <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative h-40 w-40 shrink-0">
            <svg viewBox="0 0 42 42" className="h-full w-full -rotate-90">
              <circle
                cx="21"
                cy="21"
                r="15.915"
                fill="transparent"
                stroke="#F1F5F9"
                strokeWidth="5"
              />
              {ringSegments.map((seg, i) => (
                <motion.circle
                  key={seg.status}
                  cx="21"
                  cy="21"
                  r="15.915"
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth="5"
                  strokeDasharray={`${seg.percent} ${100 - seg.percent}`}
                  strokeDashoffset={-seg.start}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.45, delay: i * 0.06 }}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {overview.kpis.totalBookings}
              </span>
              <span className="text-[11px] text-slate-500">Total Parcels</span>
            </div>
          </div>

          <div className="flex-1 space-y-2.5 w-full">
            {overview.statusBreakdown.map((item) => (
              <div key={item.status} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: STATUS_COLORS[item.status] }}
                  />
                  <span className="truncate text-slate-700">{item.label}</span>
                </div>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

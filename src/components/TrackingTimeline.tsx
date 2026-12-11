import { motion } from 'motion/react';
import {
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  PackageCheck,
  Truck,
  XCircle,
  Clock,
} from 'lucide-react';
import type { ShipmentStatus, TimelineEvent } from '../types';

const STAGES: { key: ShipmentStatus; label: string; short: string }[] = [
  { key: 'BOOKING_CONFIRMED', label: 'Booking Confirmed', short: 'Confirmed' },
  { key: 'PICKED_UP', label: 'Picked Up', short: 'Picked Up' },
  { key: 'IN_TRANSIT', label: 'In Transit', short: 'In Transit' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', short: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered', short: 'Delivered' },
];

export function StatusLabel({ status }: { status: ShipmentStatus }) {
  const styles: Record<ShipmentStatus, string> = {
    BOOKING_CONFIRMED: 'text-blue-700 bg-blue-50 border-blue-200',
    PICKED_UP: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    IN_TRANSIT: 'text-amber-700 bg-amber-50 border-amber-200',
    OUT_FOR_DELIVERY: 'text-orange-700 bg-orange-50 border-orange-200',
    DELIVERED: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    CANCELLED: 'text-red-700 bg-red-50 border-red-200',
  };

  const labels: Record<ShipmentStatus, string> = {
    BOOKING_CONFIRMED: 'Booking Confirmed',
    PICKED_UP: 'Picked Up',
    IN_TRANSIT: 'In Transit',
    OUT_FOR_DELIVERY: 'Out for Delivery',
    DELIVERED: 'Delivered',
    CANCELLED: 'Cancelled',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${styles[status]}`}
    >
      {status === 'DELIVERED' ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : status === 'CANCELLED' ? (
        <XCircle className="h-3.5 w-3.5" />
      ) : (
        <Clock className="h-3.5 w-3.5" />
      )}
      {labels[status]}
    </span>
  );
}

interface TrackingTimelineProps {
  status: ShipmentStatus;
  timeline: TimelineEvent[];
  estimatedDeliveryDate: string;
}

export function TrackingTimeline({
  status,
  timeline,
  estimatedDeliveryDate,
}: TrackingTimelineProps) {
  const isCancelled = status === 'CANCELLED';
  const activeIndex = STAGES.findIndex((s) => s.key === status);
  const progressPercent = isCancelled
    ? 0
    : activeIndex <= 0
      ? 12
      : Math.round(((activeIndex + 1) / STAGES.length) * 100);

  const stageIcons = [ClipboardCheck, PackageCheck, Truck, MapPin, CheckCircle2];

  return (
    <div className="space-y-6">
      {/* Progress Bar & Stages */}
      {isCancelled ? (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <XCircle className="h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold">This booking was cancelled</p>
            <p className="text-xs text-red-700">
              No further transit movements are scheduled for this waybill.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span className="font-medium text-slate-800">Shipment Progress</span>
            <span className="font-mono tabular-nums">
              Est. Delivery:{' '}
              {new Date(estimatedDeliveryDate).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </div>

          <div className="relative mb-5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className={`h-full rounded-full ${
                status === 'DELIVERED'
                  ? 'bg-emerald-600'
                  : 'bg-gradient-to-r from-blue-600 to-orange-500'
              }`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {STAGES.map((stage, index) => {
              const Icon = stageIcons[index];
              const reached = activeIndex >= index;
              const isCurrent = activeIndex === index;
              return (
                <div
                  key={stage.key}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                    isCurrent
                      ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                      : reached
                        ? 'border-slate-200 bg-white text-slate-800'
                        : 'border-slate-200/70 bg-transparent text-slate-400'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isCurrent
                        ? 'text-orange-500'
                        : reached
                          ? 'text-blue-600'
                          : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{stage.short}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Chronological Event Log */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          Checkpoint Activity Log
        </h4>
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {[...timeline].reverse().map((ev, i) => (
            <motion.div
              key={`${ev.timestamp}-${i}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.04 }}
              className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">{ev.title}</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-xs font-medium text-blue-700">{ev.location}</span>
                </div>
                <p className="text-xs text-slate-600">{ev.note}</p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <p className="font-mono text-xs text-slate-500 tabular-nums">
                  {new Date(ev.timestamp).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
                <p className="text-[11px] text-slate-400">Updated by {ev.updatedBy}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

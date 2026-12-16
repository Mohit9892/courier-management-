import { Package2, Printer, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { StatusLabel } from './TrackingTimeline';
import type { Shipment } from '../types';

interface WaybillModalProps {
  shipment: Shipment;
  onClose: () => void;
}

export function WaybillModal({ shipment, onClose }: WaybillModalProps) {
  const trackUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/track/${encodeURIComponent(shipment.trackingId)}`
      : `/track/${shipment.trackingId}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl print:max-h-none print:overflow-visible print:rounded-none print:border-0 print:shadow-none"
      >
        {/* Top Action Bar (hidden when printing) */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-3.5 print:hidden">
          <div className="flex items-center gap-2">
            <Package2 className="h-4.5 w-4.5 text-blue-700" />
            <span className="font-display text-sm font-bold text-slate-900">
              Printable Courier Waybill
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B132B] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              aria-label="Close waybill"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Printable Waybill Sheet */}
        <div className="space-y-6 p-6 sm:p-8 print:p-4">
          {/* Header: Branding + Tracking ID + QR */}
          <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-6 sm:flex-row sm:items-start">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B132B] text-orange-400">
                  <Package2 className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-xl font-bold tracking-tight text-slate-900">
                    SwiftShip Pro
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    Official Dispatch Waybill &amp; Receipt
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <p className="text-[11px] font-medium text-slate-500 uppercase">Tracking Number</p>
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <span className="font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {shipment.trackingId}
                  </span>
                  <StatusLabel status={shipment.status} />
                </div>
              </div>

              <p className="text-xs text-slate-500">
                Issued:{' '}
                <span className="font-mono text-slate-700">
                  {new Date(shipment.createdAt).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </p>
            </div>

            <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-3 text-center self-start">
              <QRCodeSVG value={trackUrl} size={96} level="M" />
              <span className="mt-2 font-mono text-[10px] font-medium text-slate-600">
                Scan to Track
              </span>
            </div>
          </div>

          {/* Sender & Receiver */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <p className="text-[11px] font-semibold tracking-wider text-blue-700 uppercase">
                From (Sender)
              </p>
              <p className="mt-1.5 text-sm font-bold text-slate-900">{shipment.senderName}</p>
              <p className="mt-0.5 text-xs text-slate-600">{shipment.pickupAddress}</p>
              <p className="text-xs font-medium text-slate-800">{shipment.pickupCity}</p>
              <p className="mt-1.5 font-mono text-xs text-slate-500">{shipment.senderPhone}</p>
              <p className="text-xs text-slate-500">{shipment.senderEmail}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <p className="text-[11px] font-semibold tracking-wider text-orange-600 uppercase">
                To (Recipient)
              </p>
              <p className="mt-1.5 text-sm font-bold text-slate-900">{shipment.receiverName}</p>
              <p className="mt-0.5 text-xs text-slate-600">{shipment.deliveryAddress}</p>
              <p className="text-xs font-medium text-slate-800">{shipment.deliveryCity}</p>
              <p className="mt-1.5 font-mono text-xs text-slate-500">{shipment.receiverPhone}</p>
              <p className="mt-1 text-xs text-slate-500">
                Courier: {shipment.assignedStaffName || 'Hub Linehaul Fleet'}
              </p>
            </div>
          </div>

          {/* Parcel Specs */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-4">
            <div>
              <p className="text-[11px] text-slate-500">Parcel Type</p>
              <p className="mt-0.5 text-xs font-semibold text-slate-900">{shipment.parcelType}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Weight</p>
              <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                {shipment.weightKg} kg
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Priority Tier</p>
              <p className="mt-0.5 text-xs font-semibold text-slate-900">{shipment.priority}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Declared Value</p>
              <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                ${shipment.insuredValue.toFixed(2)}
              </p>
            </div>
            {shipment.description && (
              <div className="col-span-2 sm:col-span-4 border-t border-slate-100 pt-2.5 mt-1">
                <p className="text-[11px] text-slate-500">Contents &amp; Handling Notes</p>
                <p className="mt-0.5 text-xs text-slate-800">{shipment.description}</p>
              </div>
            )}
          </div>

          {/* Itemized Payment Breakdown */}
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Payment Summary
            </p>
            <div className="mt-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Base Tariff</span>
                <span className="font-mono tabular-nums">${shipment.baseRate.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Weight Surcharge</span>
                <span className="font-mono tabular-nums">${shipment.weightCharge.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Priority Handling ({shipment.priority})</span>
                <span className="font-mono tabular-nums">${shipment.priorityFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Cargo Protection</span>
                <span className="font-mono tabular-nums">${shipment.insuranceFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Regulatory Tax (8%)</span>
                <span className="font-mono tabular-nums">${shipment.tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <span>Total Paid</span>
                <span className="font-mono text-orange-600 tabular-nums">
                  ${shipment.totalCost.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          <p className="text-center text-[11px] text-slate-400">
            SwiftShip Pro Logistics Inc. · dispatch@swiftship.pro · Track online at {trackUrl}
          </p>
        </div>
      </div>
    </div>
  );
}

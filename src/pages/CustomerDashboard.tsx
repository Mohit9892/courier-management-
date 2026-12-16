import { AnimatePresence, motion } from 'motion/react';
import {
  Eye,
  LogOut,
  Package,
  Plus,
  Printer,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StatusLabel, TrackingTimeline } from '../components/TrackingTimeline';
import { WaybillModal } from '../components/WaybillModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../lib/api';
import type { AppView, Shipment } from '../types';

interface CustomerDashboardProps {
  onNavigate: (view: AppView) => void;
}

export function CustomerDashboard({ onNavigate }: CustomerDashboardProps) {
  const { user, token, logout } = useAuth();
  const toast = useToast();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all');

  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [waybillShipment, setWaybillShipment] = useState<Shipment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Shipment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadShipments = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ shipments: Shipment[] }>('/shipments/my', { token });
      setShipments(res.shipments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load shipments.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadShipments();
  }, [loadShipments]);

  const filteredShipments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shipments.filter((s) => {
      if (filter === 'active' && (s.status === 'DELIVERED' || s.status === 'CANCELLED')) {
        return false;
      }
      if (filter === 'delivered' && s.status !== 'DELIVERED') return false;
      if (filter === 'cancelled' && s.status !== 'CANCELLED') return false;
      if (!q) return true;
      return (
        s.trackingId.toLowerCase().includes(q) ||
        s.receiverName.toLowerCase().includes(q) ||
        s.deliveryCity.toLowerCase().includes(q)
      );
    });
  }, [shipments, filter, search]);

  const stats = useMemo(() => {
    const total = shipments.length;
    const delivered = shipments.filter((s) => s.status === 'DELIVERED').length;
    const active = shipments.filter(
      (s) => s.status !== 'DELIVERED' && s.status !== 'CANCELLED',
    ).length;
    const spend = shipments
      .filter((s) => s.status !== 'CANCELLED')
      .reduce((sum, s) => sum + s.totalCost, 0);
    return { total, delivered, active, spend };
  }, [shipments]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget || !token) return;
    setCancelling(true);
    try {
      const res = await apiRequest<{ shipment: Shipment }>(
        `/shipments/${cancelTarget.id}/cancel`,
        {
          method: 'POST',
          token,
          body: { reason: cancelReason || 'Cancelled by customer prior to pickup.' },
        },
      );
      setShipments((prev) =>
        prev.map((s) => (s.id === res.shipment.id ? res.shipment : s)),
      );
      if (selectedShipment?.id === res.shipment.id) {
        setSelectedShipment(res.shipment);
      }
      setCancelTarget(null);
      setCancelReason('');
      toast.success('Booking cancelled', `Shipment ${res.shipment.trackingId} has been cancelled.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Cancellation failed.';
      setError(msg);
      toast.error('Cancellation failed', msg);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="w-full px-4 py-8 sm:px-6 lg:px-10 xl:px-14">
      {/* Workspace Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Workspace / Customer Portal / {user?.name}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Courier Shipments
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('book')}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Book New Courier</span>
          </button>
          <button
            type="button"
            onClick={() => {
              logout();
              onNavigate('home');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Bookings</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Active In Transit</p>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-700 tabular-nums">
            {stats.active}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Delivered Parcels</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {stats.delivered}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Shipping Spend</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            ${stats.spend.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start">
          {(['all', 'active', 'delivered', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by ID, city, recipient..."
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Shipments Table */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="space-y-3 p-6">
            <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
          </div>
        ) : filteredShipments.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <Package className="h-10 w-10 text-slate-300" />
            <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
              No courier bookings yet
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              Schedule your first pickup to receive a live tracking ID and automatic rate quote.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
            >
              <Plus className="h-4 w-4" />
              <span>Book First Shipment</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Tracking ID</th>
                  <th className="px-4 py-3">Route &amp; Recipient</th>
                  <th className="px-4 py-3">Parcel</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Cost</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredShipments.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-blue-700 tabular-nums whitespace-nowrap">
                      {s.trackingId}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">
                        {s.pickupCity} → {s.deliveryCity}
                      </p>
                      <p className="text-xs text-slate-500">To: {s.receiverName}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-medium text-slate-800">{s.parcelType}</p>
                      <p className="font-mono text-xs text-slate-500 tabular-nums">
                        {s.weightKg} kg · {s.priority}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusLabel status={s.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      ${s.totalCost.toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedShipment(s)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5 text-blue-600" />
                          <span>Track</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setWaybillShipment(s)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Printer className="h-3.5 w-3.5 text-slate-600" />
                          <span>Waybill</span>
                        </button>
                        {s.status === 'BOOKING_CONFIRMED' && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(s)}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Expanded Tracking Drawer / Modal */}
      <AnimatePresence>
        {selectedShipment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs text-slate-500">Live Shipment Details</p>
                  <div className="mt-1 flex flex-wrap items-center gap-3">
                    <h2 className="font-mono text-xl font-bold text-slate-900">
                      {selectedShipment.trackingId}
                    </h2>
                    <StatusLabel status={selectedShipment.status} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedShipment(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-5 space-y-5">
                {selectedShipment.deliveryProof && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
                    <p className="font-semibold text-emerald-900 uppercase tracking-wider text-[11px]">
                      Proof of Delivery Confirmed
                    </p>
                    <p className="mt-1 text-slate-800">
                      Signed by:{' '}
                      <strong className="font-semibold">
                        {selectedShipment.deliveryProof.recipientSignatureName}
                      </strong>
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                      Delivered at:{' '}
                      {new Date(selectedShipment.deliveryProof.deliveredAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                    {selectedShipment.deliveryProof.note && (
                      <p className="mt-1 text-slate-700">{selectedShipment.deliveryProof.note}</p>
                    )}
                  </div>
                )}
                <TrackingTimeline
                  status={selectedShipment.status}
                  timeline={selectedShipment.timeline}
                  estimatedDeliveryDate={selectedShipment.estimatedDeliveryDate}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cancel Booking Confirmation Modal */}
      <AnimatePresence>
        {cancelTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6"
            >
              <h3 className="font-display text-lg font-bold text-slate-900">
                Cancel Courier Booking {cancelTarget.trackingId}?
              </h3>
              <p className="mt-1.5 text-xs text-slate-600">
                This booking is currently awaiting pickup and is eligible for immediate
                cancellation.
              </p>
              <div className="mt-4">
                <label className="block text-xs font-semibold text-slate-700">
                  Cancellation Reason (optional)
                </label>
                <input
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Schedule changed"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Keep Booking
                </button>
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleConfirmCancel}
                  className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {waybillShipment && (
        <WaybillModal shipment={waybillShipment} onClose={() => setWaybillShipment(null)} />
      )}
    </div>
  );
}

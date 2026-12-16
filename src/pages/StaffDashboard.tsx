import { motion } from 'motion/react';
import {
  CheckCircle2,
  ClipboardList,
  LogOut,
  MapPin,
  Navigation,
  Printer,
  Truck,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { StatusLabel, TrackingTimeline } from '../components/TrackingTimeline';
import { WaybillModal } from '../components/WaybillModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../lib/api';
import type { AppView, Shipment, ShipmentStatus } from '../types';

interface StaffDashboardProps {
  onNavigate: (view: AppView) => void;
}

const NEXT_STATUS_OPTIONS: Record<ShipmentStatus, ShipmentStatus[]> = {
  BOOKING_CONFIRMED: ['PICKED_UP', 'IN_TRANSIT'],
  PICKED_UP: ['IN_TRANSIT', 'OUT_FOR_DELIVERY'],
  IN_TRANSIT: ['OUT_FOR_DELIVERY', 'DELIVERED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

const STATUS_BUTTON_LABEL: Record<ShipmentStatus, string> = {
  BOOKING_CONFIRMED: 'Confirm Booking',
  PICKED_UP: 'Mark Picked Up',
  IN_TRANSIT: 'Mark In Transit',
  OUT_FOR_DELIVERY: 'Mark Out for Delivery',
  DELIVERED: 'Complete Delivery',
  CANCELLED: 'Cancelled',
};

export function StaffDashboard({ onNavigate }: StaffDashboardProps) {
  const { user, token, logout } = useAuth();
  const toast = useToast();
  const [assigned, setAssigned] = useState<Shipment[]>([]);
  const [availablePickups, setAvailablePickups] = useState<Shipment[]>([]);
  const [tab, setTab] = useState<'assigned' | 'queue' | 'history'>('assigned');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [locationInputs, setLocationInputs] = useState<Record<string, string>>({});
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [signatureInputs, setSignatureInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [waybillShipment, setWaybillShipment] = useState<Shipment | null>(null);

  const loadDeliveries = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ assigned: Shipment[]; availablePickups: Shipment[] }>(
        '/staff/deliveries',
        { token },
      );
      setAssigned(res.assigned);
      setAvailablePickups(res.availablePickups);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assigned deliveries.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  const activeDeliveries = assigned.filter(
    (s) => s.status !== 'DELIVERED' && s.status !== 'CANCELLED',
  );
  const completedDeliveries = assigned.filter((s) => s.status === 'DELIVERED');

  const handleClaimPickup = async (shipmentId: string) => {
    if (!token) return;
    setBusyId(shipmentId);
    setError('');
    try {
      await apiRequest(`/staff/deliveries/${shipmentId}/claim`, {
        method: 'POST',
        token,
      });
      await loadDeliveries();
      setTab('assigned');
      toast.success('Dispatch claimed', 'Shipment added to your active delivery queue.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to claim pickup.';
      setError(msg);
      toast.error('Claim failed', msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvanceStatus = async (shipment: Shipment, nextStatus: ShipmentStatus) => {
    if (!token) return;
    setBusyId(shipment.id);
    setError('');
    try {
      const res = await apiRequest<{ shipment: Shipment }>(
        `/staff/deliveries/${shipment.id}/status`,
        {
          method: 'PATCH',
          token,
          body: {
            status: nextStatus,
            location:
              locationInputs[shipment.id] ||
              (nextStatus === 'DELIVERED' ? shipment.deliveryCity : user?.hubCity || shipment.pickupCity),
            note: noteInputs[shipment.id] || '',
            recipientSignatureName:
              nextStatus === 'DELIVERED' ? signatureInputs[shipment.id] || shipment.receiverName : undefined,
          },
        },
      );
      setAssigned((prev) =>
        prev.map((item) => (item.id === res.shipment.id ? res.shipment : item)),
      );
      setLocationInputs((prev) => ({ ...prev, [shipment.id]: '' }));
      setNoteInputs((prev) => ({ ...prev, [shipment.id]: '' }));
      toast.success('Status updated', `${res.shipment.trackingId} marked as ${nextStatus.replaceAll('_', ' ')}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update delivery status.';
      setError(msg);
      toast.error('Update failed', msg);
    } finally {
      setBusyId(null);
    }
  };

  const currentList =
    tab === 'assigned'
      ? activeDeliveries
      : tab === 'queue'
        ? availablePickups
        : completedDeliveries;

  return (
    <div className="w-full px-4 py-8 sm:px-6 lg:px-10 xl:px-14">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Workspace / Delivery Fleet / {user?.name}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Courier Dispatch &amp; Route Console
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {user?.vehicleType || 'Electric Cargo Van'} ·{' '}
            <span className="font-mono">{user?.vehiclePlate || 'SWF-FLEET'}</span> ·{' '}
            {user?.hubCity || 'Regional Hub'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            onNavigate('home');
          }}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:self-auto whitespace-nowrap"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">My Active Deliveries</p>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-700 tabular-nums">
            {activeDeliveries.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Open Hub Pickups</p>
          <p className="mt-1 font-mono text-2xl font-bold text-orange-600 tabular-nums">
            {availablePickups.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Completed Deliveries</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {completedDeliveries.length}
          </p>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="mt-6 flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 self-start w-fit">
        <button
          type="button"
          onClick={() => setTab('assigned')}
          className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'assigned'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Assigned Deliveries ({activeDeliveries.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('queue')}
          className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'queue'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Open Pickups Queue ({availablePickups.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'history'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Delivery History ({completedDeliveries.length})
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Deliveries List */}
      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="h-20 w-full animate-pulse rounded-xl bg-slate-100" />
            <div className="h-20 w-full animate-pulse rounded-xl bg-slate-100" />
          </div>
        ) : currentList.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
            {tab === 'history' ? (
              <CheckCircle2 className="h-10 w-10 text-slate-300" />
            ) : (
              <Truck className="h-10 w-10 text-slate-300" />
            )}
            <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
              {tab === 'assigned'
                ? 'No active deliveries assigned yet'
                : tab === 'queue'
                  ? 'No unassigned pickups waiting'
                  : 'No completed deliveries recorded yet'}
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              {tab === 'assigned' && availablePickups.length > 0
                ? 'Switch to Open Pickups Queue to claim available parcels, or wait for Admin dispatch.'
                : 'Updates appear here automatically as parcels are dispatched and delivered.'}
            </p>
            {tab === 'assigned' && availablePickups.length > 0 && (
              <button
                type="button"
                onClick={() => setTab('queue')}
                className="mt-4 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
              >
                View Open Pickups ({availablePickups.length})
              </button>
            )}
          </div>
        ) : (
          currentList.map((shipment) => {
            const nextOptions = NEXT_STATUS_OPTIONS[shipment.status];
            const isExpanded = expandedId === shipment.id;
            return (
              <motion.div
                key={shipment.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-base font-bold text-blue-700 tabular-nums">
                        {shipment.trackingId}
                      </span>
                      <StatusLabel status={shipment.status} />
                      <span className="text-xs text-slate-500">
                        {shipment.parcelType} · {shipment.weightKg} kg · {shipment.priority}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-sm text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-blue-600" />
                        Pickup: <strong className="text-slate-900">{shipment.pickupAddress}</strong> ({shipment.pickupCity})
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Navigation className="h-4 w-4 text-orange-500" />
                        Drop: <strong className="text-slate-900">{shipment.deliveryAddress}</strong> ({shipment.deliveryCity})
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      Recipient: {shipment.receiverName} ({shipment.receiverPhone}) · Sender:{' '}
                      {shipment.senderName} ({shipment.senderPhone})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setWaybillShipment(shipment)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Waybill</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : shipment.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <ClipboardList className="h-3.5 w-3.5" />
                      <span>{isExpanded ? 'Hide Timeline' : 'View Timeline'}</span>
                    </button>

                    {tab === 'queue' && (
                      <button
                        type="button"
                        disabled={busyId === shipment.id}
                        onClick={() => handleClaimPickup(shipment.id)}
                        className="rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                      >
                        {busyId === shipment.id ? 'Claiming...' : 'Claim Dispatch'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Status Update Bar for Assigned Active Deliveries */}
                {tab === 'assigned' && nextOptions.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 lg:grid-cols-12 lg:items-center">
                    <input
                      type="text"
                      value={locationInputs[shipment.id] || ''}
                      onChange={(e) =>
                        setLocationInputs((prev) => ({ ...prev, [shipment.id]: e.target.value }))
                      }
                      placeholder={`Checkpoint location (default: ${shipment.deliveryCity})`}
                      className="h-9 rounded-lg border border-slate-300 px-3 text-xs lg:col-span-4 focus:border-blue-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={noteInputs[shipment.id] || ''}
                      onChange={(e) =>
                        setNoteInputs((prev) => ({ ...prev, [shipment.id]: e.target.value }))
                      }
                      placeholder="Delivery note (e.g., Signed at front desk)"
                      className="h-9 rounded-lg border border-slate-300 px-3 text-xs lg:col-span-3 focus:border-blue-600 focus:outline-none"
                    />
                    {nextOptions.includes('DELIVERED') && (
                      <input
                        type="text"
                        value={signatureInputs[shipment.id] || ''}
                        onChange={(e) =>
                          setSignatureInputs((prev) => ({ ...prev, [shipment.id]: e.target.value }))
                        }
                        placeholder={`Recipient signature (default: ${shipment.receiverName})`}
                        className="h-9 rounded-lg border border-slate-300 px-3 text-xs lg:col-span-3 focus:border-blue-600 focus:outline-none"
                      />
                    )}
                    <div
                      className={`flex flex-wrap gap-2 lg:justify-end ${
                        nextOptions.includes('DELIVERED') ? 'lg:col-span-2' : 'lg:col-span-5'
                      }`}
                    >
                      {nextOptions.map((nextSt) => (
                        <button
                          key={nextSt}
                          type="button"
                          disabled={busyId === shipment.id}
                          onClick={() => handleAdvanceStatus(shipment, nextSt)}
                          className={`rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-60 whitespace-nowrap ${
                            nextSt === 'DELIVERED'
                              ? 'bg-emerald-600 hover:bg-emerald-700'
                              : 'bg-[#0B132B] hover:bg-blue-700'
                          }`}
                        >
                          {busyId === shipment.id ? 'Updating...' : STATUS_BUTTON_LABEL[nextSt]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isExpanded && (
                  <div className="mt-5 border-t border-slate-200 pt-5">
                    <TrackingTimeline
                      status={shipment.status}
                      timeline={shipment.timeline}
                      estimatedDeliveryDate={shipment.estimatedDeliveryDate}
                    />
                  </div>
                )}
              </motion.div>
            );
          })
        )}
      </div>

      {waybillShipment && (
        <WaybillModal shipment={waybillShipment} onClose={() => setWaybillShipment(null)} />
      )}
    </div>
  );
}

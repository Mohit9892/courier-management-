import { motion } from 'motion/react';
import { ArrowRight, Copy, MapPin, Package, Search, Scale, Clock, UserCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { StatusLabel, TrackingTimeline } from '../components/TrackingTimeline';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../lib/api';
import type { PublicTrackResult } from '../types';

interface TrackPageProps {
  initialTrackingId?: string;
}

const QUICK_SAMPLES = ['SWF-849201', 'SWF-731044', 'SWF-558912', 'SWF-602190', 'SWF-419822'];

export function TrackPage({ initialTrackingId = '' }: TrackPageProps) {
  const { trackingId: paramTrackingId } = useParams<{ trackingId?: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const resolvedInitial = (paramTrackingId || initialTrackingId || 'SWF-849201').trim().toUpperCase();
  const [query, setQuery] = useState(resolvedInitial);
  const [result, setResult] = useState<PublicTrackResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const lookupTracking = async (idToFetch: string, syncUrl = false) => {
    const clean = idToFetch.trim().toUpperCase();
    if (!clean) {
      setError('Please enter a tracking ID.');
      return;
    }
    if (syncUrl) {
      navigate(`/track/${encodeURIComponent(clean)}`, { replace: true });
    }
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<PublicTrackResult>(`/track/${encodeURIComponent(clean)}`);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Unable to locate shipment.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const target = (paramTrackingId || initialTrackingId || 'SWF-849201').trim().toUpperCase();
    setQuery(target);
    lookupTracking(target, false);
  }, [paramTrackingId, initialTrackingId]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    lookupTracking(query, true);
  };

  const handleCopyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      toast.success('Tracking ID copied', `${id} copied to clipboard.`);
    } catch {
      toast.info('Tracking ID', id);
    }
  };

  return (
    <div className="w-full px-4 py-10 sm:px-6 lg:px-10 xl:px-14">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-8"
      >
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
            Real-Time Parcel Visibility
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Track Your Shipment
          </h1>
          <p className="text-sm text-slate-600">
            Enter your unique SwiftShip tracking number to view live transit milestones and
            estimated delivery date.
          </p>
        </div>

        {/* Search Box */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter Tracking ID (e.g. SWF-849201)"
                className="h-12 w-full rounded-lg border border-slate-300 bg-slate-50 pl-10 pr-4 font-mono text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-orange-500 px-6 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <span>{loading ? 'Searching...' : 'Track Shipment'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Quick demo shipments:</span>
            {QUICK_SAMPLES.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setQuery(id);
                  lookupTracking(id, true);
                }}
                className={`rounded-md border px-2.5 py-1 font-mono transition-colors ${
                  result?.trackingId === id
                    ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300'
                }`}
              >
                {id}
              </button>
            ))}
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-slate-100" />
            <div className="h-36 w-full animate-pulse rounded-xl bg-slate-100" />
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            <p className="font-semibold">Tracking ID Not Found</p>
            <p className="mt-1 text-red-700">{error}</p>
          </div>
        )}

        {/* Result Card */}
        {!loading && result && (
          <motion.div
            key={result.trackingId}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
          >
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">Waybill Tracking Number</p>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-mono text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {result.trackingId}
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleCopyId(result.trackingId)}
                    title="Copy tracking ID"
                    aria-label="Copy tracking ID"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <StatusLabel status={result.status} />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-700">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  <span className="font-medium">{result.pickupCity}</span>
                  <span className="text-slate-400">→</span>
                  <span className="font-semibold text-slate-900">{result.deliveryCity}</span>
                </div>
              </div>
            </div>

            {/* Key Specifications Strip */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Package className="h-3.5 w-3.5 text-blue-600" />
                  <span>Parcel Type</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">{result.parcelType}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Scale className="h-3.5 w-3.5 text-blue-600" />
                  <span>Weight</span>
                </div>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {result.weightKg} kg
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-orange-500" />
                  <span>Priority Tier</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">{result.priority}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <UserCheck className="h-3.5 w-3.5 text-blue-600" />
                  <span>Assigned Courier</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900 truncate">
                  {result.assignedStaffName || 'Hub Linehaul Fleet'}
                </p>
              </div>
            </div>

            <TrackingTimeline
              status={result.status}
              timeline={result.timeline}
              estimatedDeliveryDate={result.estimatedDeliveryDate}
            />
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

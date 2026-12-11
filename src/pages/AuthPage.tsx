import { motion } from 'motion/react';
import { ArrowRight, KeyRound, ShieldCheck, Truck, User } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { AppView, UserRole } from '../types';

interface AuthPageProps {
  onSuccess: (nextView: AppView) => void;
  defaultRole?: UserRole;
  returnToBooking?: boolean;
}

export function AuthPage({
  onSuccess,
  defaultRole = 'customer',
  returnToBooking = false,
}: AuthPageProps) {
  const { login, register, claimAdmin } = useAuth();
  const [role, setRole] = useState<UserRole>(defaultRole);
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [adminStatus, setAdminStatus] = useState<{
    adminClaimed: boolean;
    envPasscodeConfigured: boolean;
  } | null>(null);

  // Shared fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');

  // Staff fields
  const [vehicleType, setVehicleType] = useState('Electric Cargo Van');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [hubCity, setHubCity] = useState('San Francisco, CA');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ adminClaimed: boolean; envPasscodeConfigured: boolean }>('/auth/admin-status')
      .then((res) => setAdminStatus(res))
      .catch(() => setAdminStatus({ adminClaimed: true, envPasscodeConfigured: false }));
  }, []);

  const redirectAfterAuth = (userRole: UserRole) => {
    if (returnToBooking && (userRole === 'customer' || userRole === 'admin')) {
      onSuccess('book');
      return;
    }
    if (userRole === 'admin') onSuccess('admin-dashboard');
    else if (userRole === 'staff') onSuccess('staff-dashboard');
    else onSuccess('customer-dashboard');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (role === 'admin' && adminStatus && !adminStatus.adminClaimed && !adminStatus.envPasscodeConfigured) {
        const claimed = await claimAdmin({ name, email, password });
        redirectAfterAuth(claimed.role);
        return;
      }

      if (mode === 'register' && (role === 'customer' || role === 'staff')) {
        const created = await register({
          role,
          name,
          email,
          phone,
          address,
          password,
          vehicleType: role === 'staff' ? vehicleType : undefined,
          vehiclePlate: role === 'staff' ? vehiclePlate : undefined,
          hubCity: role === 'staff' ? hubCity : undefined,
        });
        redirectAfterAuth(created.role);
        return;
      }

      const signedIn = await login({ email, password, role });
      redirectAfterAuth(signedIn.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const isFirstRunAdminClaim =
    role === 'admin' &&
    adminStatus !== null &&
    !adminStatus.adminClaimed &&
    !adminStatus.envPasscodeConfigured;

  const roleTabs: { id: UserRole; label: string; icon: typeof User; desc: string }[] = [
    { id: 'customer', label: 'Customer', icon: User, desc: 'Book couriers & track orders' },
    { id: 'staff', label: 'Delivery Staff', icon: Truck, desc: 'Manage pickups & drop-offs' },
    { id: 'admin', label: 'Admin', icon: ShieldCheck, desc: 'Fleet dispatch & analytics' },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12"
      >
        {/* Left Navy Context Panel */}
        <div className="flex flex-col justify-between bg-[#0B132B] p-8 text-white lg:col-span-5">
          <div className="space-y-4">
            <p className="text-xs font-semibold tracking-wider text-orange-400 uppercase">
              Role-Based Workspace Access
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight">
              SwiftShip Pro Portals
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Sign in with JWT-secured authentication tailored to your operational role—from booking
              new parcels to dispatching couriers and analyzing hub performance.
            </p>
          </div>

          <div className="mt-8 space-y-3 border-t border-white/15 pt-6 text-xs text-slate-300">
            <div className="flex items-start gap-2.5">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
              <p>
                <span className="font-semibold text-white">Customers &amp; Fleet Staff:</span>{' '}
                Register a new account immediately using the Create Account toggle.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
              <p>
                <span className="font-semibold text-white">First-Run Admin Setup:</span> The first
                operator can claim the Admin Console directly on the Admin tab.
              </p>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-8 lg:col-span-7">
          {/* Role Switcher */}
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1">
            {roleTabs.map((tab) => {
              const Icon = tab.icon;
              const active = role === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setRole(tab.id);
                    setError('');
                    if (tab.id === 'admin') setMode('login');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Sign In / Register Toggle for Customer & Staff */}
          {role !== 'admin' && (
            <div className="mt-6 flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {mode === 'login'
                    ? `${role === 'staff' ? 'Delivery Personnel' : 'Customer'} Sign In`
                    : `Create ${role === 'staff' ? 'Fleet Courier' : 'Customer'} Account`}
                </h2>
                <p className="text-xs text-slate-500">
                  {roleTabs.find((t) => t.id === role)?.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode((m) => (m === 'login' ? 'register' : 'login'));
                  setError('');
                }}
                className="text-xs font-semibold text-blue-700 hover:text-orange-600 whitespace-nowrap"
              >
                {mode === 'login' ? 'Create Account →' : 'Already have an account?'}
              </button>
            </div>
          )}

          {/* Admin Header */}
          {role === 'admin' && (
            <div className="mt-6 border-b border-slate-200 pb-4">
              <h2 className="font-display text-xl font-bold text-slate-900">
                {isFirstRunAdminClaim
                  ? 'Claim Initial Admin Workspace'
                  : 'Admin Dispatch Console Sign In'}
              </h2>
              <p className="text-xs text-slate-500">
                {isFirstRunAdminClaim
                  ? 'No admin account has been configured yet. Create the primary administrator credentials below.'
                  : 'Enter your administrator credentials to manage shipments, fleet staff, and analytics.'}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {(mode === 'register' || isFirstRunAdminClaim) && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700">Email Address</label>
              <input
                type="email"
                required={!adminStatus?.envPasscodeConfigured || role !== 'admin'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            {mode === 'register' && role !== 'admin' && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (415) 555-0192"
                      className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      {role === 'staff' ? 'Assigned Hub City' : 'Primary Street Address'}
                    </label>
                    {role === 'staff' ? (
                      <input
                        type="text"
                        required
                        value={hubCity}
                        onChange={(e) => setHubCity(e.target.value)}
                        placeholder="San Francisco, CA"
                        className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      />
                    ) : (
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="480 Market St, San Francisco"
                        className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      />
                    )}
                  </div>
                </div>

                {role === 'staff' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Vehicle Type
                      </label>
                      <select
                        value={vehicleType}
                        onChange={(e) => setVehicleType(e.target.value)}
                        className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      >
                        <option value="Electric Cargo Van">Electric Cargo Van</option>
                        <option value="Sprinter Box Truck">Sprinter Box Truck</option>
                        <option value="Express Motorcycle">Express Motorcycle</option>
                        <option value="Regional Freight Van">Regional Freight Van</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Vehicle Plate / Fleet ID
                      </label>
                      <input
                        type="text"
                        required
                        value={vehiclePlate}
                        onChange={(e) => setVehiclePlate(e.target.value)}
                        placeholder="SWF-EV-408"
                        className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {isFirstRunAdminClaim
                  ? 'Choose Admin Password (min 8 chars)'
                  : adminStatus?.envPasscodeConfigured && role === 'admin'
                    ? 'Admin Access Passcode'
                    : 'Password'}
              </label>
              <input
                type="password"
                required
                minLength={isFirstRunAdminClaim ? 8 : 6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0B132B] px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              <span>
                {submitting
                  ? 'Authenticating...'
                  : isFirstRunAdminClaim
                    ? 'Claim Admin Workspace'
                    : mode === 'register' && role !== 'admin'
                      ? 'Create Account & Continue'
                      : 'Sign In to Portal'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

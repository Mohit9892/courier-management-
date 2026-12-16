import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Truck,
  User,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../lib/api';
import type { AppView, UserRole } from '../types';

interface AuthPageProps {
  onSuccess: (nextView: AppView) => void;
  defaultRole?: UserRole;
  returnToBooking?: boolean;
}

const ROLE_PORTAL_INFO: Record<
  UserRole,
  {
    eyebrow: string;
    title: string;
    summary: string;
    highlights: string[];
    badge: string;
  }
> = {
  customer: {
    eyebrow: 'Customer Workspace',
    title: 'Book, Quote & Track Every Parcel',
    summary:
      'Create shipments in seconds with locked-in tariff quotes, monitor live checkpoint scans, and download receipts from your personal portal.',
    highlights: [
      'Instant weight & priority rate locking',
      'Real-time timeline & signature proof',
      'Full shipment archive & cancellation controls',
    ],
    badge: 'JWT + scrypt Protected',
  },
  staff: {
    eyebrow: 'Fleet Courier Portal',
    title: 'Scan Pickups & Dispatch Routes',
    summary:
      'Receive assigned depot manifests, scan parcels onto electric vans, and push instant transit checkpoint updates to customers.',
    highlights: [
      'Live assigned pickup & drop-off queue',
      'One-tap status & hub location updates',
      'Vehicle & hub telemetry linked to dispatch',
    ],
    badge: 'Field Courier Verified',
  },
  admin: {
    eyebrow: 'Admin Dispatch Console',
    title: 'Orchestrate Fleet & Hub Analytics',
    summary:
      'Assign couriers to incoming bookings, monitor 7-day volume and revenue charts, and manage active fleet accounts across all 42 hubs.',
    highlights: [
      'Interactive shipment & courier assignment',
      'Live KPI dashboard & volume breakdown',
      'Account status & fleet oversight controls',
    ],
    badge: 'Elevated Admin Access',
  },
};

function evaluatePasswordStrength(pwd: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!pwd) return { score: 0, label: 'Enter password', color: 'bg-slate-200' };
  let score = 0;
  if (pwd.length >= 6) score++;
  if (pwd.length >= 8) score++;
  if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Strong', color: 'bg-blue-600' };
  return { score: 4, label: 'Excellent', color: 'bg-emerald-500' };
}

export function AuthPage({
  onSuccess,
  defaultRole = 'customer',
  returnToBooking = false,
}: AuthPageProps) {
  const { login, register, claimAdmin } = useAuth();
  const toast = useToast();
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
  const [showPassword, setShowPassword] = useState(false);

  // Staff fields
  const [vehicleType, setVehicleType] = useState('Electric Cargo Van');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [hubCity, setHubCity] = useState('San Francisco, CA');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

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
      if (
        role === 'admin' &&
        adminStatus &&
        !adminStatus.adminClaimed &&
        !adminStatus.envPasscodeConfigured
      ) {
        const claimed = await claimAdmin({ name, email, password });
        toast.success('Admin workspace claimed', `Welcome, ${claimed.name}.`);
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
        toast.success('Account created', `Welcome to SwiftShip Pro, ${created.name}.`);
        redirectAfterAuth(created.role);
        return;
      }

      const signedIn = await login({ email, password, role });
      toast.success('Signed in', `Welcome back, ${signedIn.name}.`);
      redirectAfterAuth(signedIn.role);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setError(msg);
      toast.error('Authentication error', msg);
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const fillSampleRegistration = () => {
    const suffix = Math.floor(100 + Math.random() * 900);
    setError('');
    if (role === 'staff') {
      setName('Jordan Reyes');
      setEmail(`courier.${suffix}@swiftship.demo`);
      setPhone('+1 (415) 555-0184');
      setHubCity('San Francisco, CA');
      setVehicleType('Electric Cargo Van');
      setVehiclePlate(`SWF-EV-${suffix}`);
      setPassword(`Courier#${suffix}`);
    } else {
      setName('Alex Mercer');
      setEmail(`alex.${suffix}@swiftship.demo`);
      setPhone('+1 (415) 555-0192');
      setAddress('480 Market St, San Francisco, CA');
      setPassword(`SwiftShip#${suffix}`);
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

  const portalInfo = ROLE_PORTAL_INFO[role];
  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);
  const showStrengthMeter = mode === 'register' || isFirstRunAdminClaim;

  return (
    <div className="relative overflow-hidden py-10 sm:py-14">
      {/* Subtle page ambient accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-[720px] -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl"
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl lg:grid-cols-12"
        >
          {/* Left Navy Dynamic Role Preview Panel */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-[#0B132B] p-8 text-white lg:col-span-5">
            <motion.div
              aria-hidden="true"
              animate={{ scale: [1, 1.08, 1], opacity: [0.22, 0.35, 0.22] }}
              transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-blue-600/30 blur-3xl"
            />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-blue-200">
                <Lock className="h-3 w-3 text-orange-400" />
                <span>{portalInfo.badge}</span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={role}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22 }}
                  className="mt-6 space-y-4"
                >
                  <p className="text-xs font-semibold tracking-wider text-orange-400 uppercase">
                    {portalInfo.eyebrow}
                  </p>
                  <h1 className="font-display text-3xl font-bold tracking-tight">
                    {portalInfo.title}
                  </h1>
                  <p className="text-sm leading-relaxed text-slate-300">{portalInfo.summary}</p>

                  <ul className="space-y-2.5 pt-2">
                    {portalInfo.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-xs text-slate-200">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="relative z-10 mt-8 space-y-3 border-t border-white/15 pt-6 text-xs text-slate-300">
              <div className="flex items-start gap-2.5">
                <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                <p>
                  <span className="font-semibold text-white">Instant Onboarding:</span> Customers
                  and fleet couriers can switch to Create Account to register immediately.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
                <p>
                  <span className="font-semibold text-white">First-Run Admin Setup:</span> Claim the
                  Admin Console on the Admin tab if no admin exists yet.
                </p>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-6 sm:p-8 lg:col-span-7">
            {/* Spring-Animated Role Switcher */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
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
                    className={`relative flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-role-pill"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-white shadow-sm"
                      />
                    )}
                    <Icon
                      className={`relative z-10 h-3.5 w-3.5 ${
                        active ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Sign In / Register Mode Switcher for Customer & Staff */}
            {role !== 'admin' ? (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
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

                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {(['login', 'register'] as const).map((m) => {
                    const active = mode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setMode(m);
                          setError('');
                        }}
                        className={`relative rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="auth-mode-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-md bg-white shadow-xs"
                          />
                        )}
                        <span className="relative z-10">
                          {m === 'login' ? 'Sign In' : 'Create Account'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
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

            {/* Quick Sample Profile Helper in Register Mode */}
            <AnimatePresence>
              {mode === 'register' && role !== 'admin' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200/80 bg-blue-50/70 px-3.5 py-2.5 text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-blue-900">
                      <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                      <span>Testing the portal? Populate sample details in one click.</span>
                    </span>
                    <button
                      type="button"
                      onClick={fillSampleRegistration}
                      className="rounded-lg bg-white px-2.5 py-1 font-semibold text-blue-700 shadow-xs transition-colors hover:bg-blue-700 hover:text-white"
                    >
                      Auto-fill {role === 'staff' ? 'Courier' : 'Customer'}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.form
              key={shakeKey}
              animate={error ? { x: [0, -6, 6, -4, 4, 0] } : undefined}
              transition={{ duration: 0.32 }}
              onSubmit={handleSubmit}
              className="mt-5 space-y-4"
            >
              <AnimatePresence initial={false}>
                {(mode === 'register' || isFirstRunAdminClaim) && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Mercer"
                      className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 transition-shadow focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Email Address</label>
                <input
                  type="email"
                  required={!adminStatus?.envPasscodeConfigured || role !== 'admin'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 transition-shadow focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <AnimatePresence initial={false}>
                {mode === 'register' && role !== 'admin' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.24 }}
                    className="space-y-4 overflow-hidden"
                  >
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
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {isFirstRunAdminClaim
                    ? 'Choose Admin Password (min 8 chars)'
                    : adminStatus?.envPasscodeConfigured && role === 'admin'
                      ? 'Admin Access Passcode'
                      : 'Password'}
                </label>
                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={isFirstRunAdminClaim ? 8 : 6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 w-full rounded-lg border border-slate-300 pl-3.5 pr-10 text-sm text-slate-900 transition-shadow focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {showStrengthMeter && (
                  <div className="mt-2 space-y-1">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((seg) => (
                        <div
                          key={seg}
                          className={`h-1.5 rounded-full transition-colors duration-300 ${
                            strength.score >= seg ? strength.color : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Password strength:{' '}
                      <span className="font-semibold text-slate-700">{strength.label}</span>
                    </p>
                  </div>
                )}
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                  >
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                type="submit"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.99 }}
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
              </motion.button>
            </motion.form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

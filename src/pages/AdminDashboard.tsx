import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Building2,
  Download,
  Eye,
  LogOut,
  Package,
  Plus,
  Search,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AdminCharts } from '../components/AdminCharts';
import { StatusLabel, TrackingTimeline } from '../components/TrackingTimeline';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../lib/api';
import type {
  AdminOverview,
  AppView,
  Branch,
  Shipment,
  ShipmentStatus,
  UserProfile,
  Vehicle,
} from '../types';

interface AdminDashboardProps {
  onNavigate: (view: AppView) => void;
}

const ALL_STATUSES: ShipmentStatus[] = [
  'BOOKING_CONFIRMED',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const { user, token, logout } = useAuth();
  const toast = useToast();
  const [section, setSection] = useState<
    'overview' | 'shipments' | 'customers' | 'staff' | 'vehicles' | 'branches'
  >('overview');

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ShipmentStatus>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add Staff Modal
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffVehicle, setStaffVehicle] = useState('Electric Cargo Van');
  const [staffPlate, setStaffPlate] = useState('');
  const [staffHub, setStaffHub] = useState('San Francisco, CA');
  const [staffPassword, setStaffPassword] = useState('');
  const [creatingStaff, setCreatingStaff] = useState(false);

  // Add Vehicle Modal
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [vehNumber, setVehNumber] = useState('');
  const [vehType, setVehType] = useState('Electric Cargo Van');
  const [vehCapacity, setVehCapacity] = useState('800');
  const [vehFuel, setVehFuel] = useState<'Electric' | 'Diesel' | 'Hybrid' | 'Gasoline'>('Electric');
  const [vehHub, setVehHub] = useState('San Francisco, CA');
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [vehicleStatusFilter, setVehicleStatusFilter] = useState<'ALL' | Vehicle['status']>('ALL');

  // Add Branch Modal
  const [showAddBranch, setShowAddBranch] = useState(false);
  const [brName, setBrName] = useState('');
  const [brCode, setBrCode] = useState('');
  const [brCity, setBrCity] = useState('');
  const [brState, setBrState] = useState('');
  const [brManager, setBrManager] = useState('');
  const [brPhone, setBrPhone] = useState('');
  const [branchSearch, setBranchSearch] = useState('');

  const loadAll = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const [ovRes, shpRes, usrRes, vehRes, brRes] = await Promise.all([
        apiRequest<AdminOverview>('/admin/overview', { token }),
        apiRequest<{ shipments: Shipment[] }>('/admin/shipments', { token }),
        apiRequest<{ users: UserProfile[] }>('/admin/users', { token }),
        apiRequest<{ vehicles: Vehicle[] }>('/admin/vehicles', { token }),
        apiRequest<{ branches: Branch[] }>('/admin/branches', { token }),
      ]);
      setOverview(ovRes);
      setShipments(shpRes.shipments);
      setUsers(usrRes.users);
      setVehicles(vehRes.vehicles);
      setBranches(brRes.branches);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console data.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const customers = useMemo(() => users.filter((u) => u.role === 'customer'), [users]);
  const staffList = useMemo(() => users.filter((u) => u.role === 'staff'), [users]);

  const filteredShipments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shipments.filter((s) => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.trackingId.toLowerCase().includes(q) ||
        s.customerName.toLowerCase().includes(q) ||
        s.receiverName.toLowerCase().includes(q) ||
        s.deliveryCity.toLowerCase().includes(q)
      );
    });
  }, [shipments, statusFilter, search]);

  const handleUpdateShipment = async (
    shipmentId: string,
    patch: { status?: ShipmentStatus; assignedStaffId?: string },
  ) => {
    if (!token) return;
    setUpdatingId(shipmentId);
    setError('');
    try {
      await apiRequest(`/admin/shipments/${shipmentId}`, {
        method: 'PATCH',
        token,
        body: patch,
      });
      await loadAll();
      toast.success('Shipment updated', 'Dispatch record saved.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update shipment.';
      setError(msg);
      toast.error('Update failed', msg);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteShipment = async (shipmentId: string) => {
    if (!token) return;
    setUpdatingId(shipmentId);
    try {
      await apiRequest(`/admin/shipments/${shipmentId}`, { method: 'DELETE', token });
      await loadAll();
      toast.success('Shipment deleted', 'Record removed from dispatch queue.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete shipment.';
      setError(msg);
      toast.error('Delete failed', msg);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleUserStatus = async (u: UserProfile) => {
    if (!token) return;
    const nextStatus = u.status === 'active' ? 'suspended' : 'active';
    try {
      await apiRequest(`/admin/users/${u.id}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus },
      });
      await loadAll();
      toast.success('Account updated', `${u.name} is now ${nextStatus}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update user status.';
      setError(msg);
      toast.error('Status update failed', msg);
    }
  };

  const handleCreateStaff = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setCreatingStaff(true);
    setError('');
    try {
      await apiRequest('/admin/staff', {
        method: 'POST',
        token,
        body: {
          name: staffName,
          email: staffEmail,
          phone: staffPhone,
          vehicleType: staffVehicle,
          vehiclePlate: staffPlate,
          hubCity: staffHub,
          password: staffPassword,
        },
      });
      setShowAddStaff(false);
      setStaffName('');
      setStaffEmail('');
      setStaffPhone('');
      setStaffPlate('');
      setStaffPassword('');
      await loadAll();
      toast.success('Courier added', `${staffName} has been added to the delivery fleet.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to add delivery personnel.';
      setError(msg);
      toast.error('Failed to add courier', msg);
    } finally {
      setCreatingStaff(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Tracking ID', 'Customer', 'Pickup City', 'Delivery City', 'Status', 'Weight (kg)', 'Total ($)'];
    const rows = filteredShipments.map((s) => [
      s.trackingId,
      `"${s.customerName.replace(/"/g, '""')}"`,
      `"${s.pickupCity.replace(/"/g, '""')}"`,
      `"${s.deliveryCity.replace(/"/g, '""')}"`,
      s.status,
      s.weightKg,
      s.totalCost.toFixed(2),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `swiftship-shipments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported', `Exported ${filteredShipments.length} shipment records.`);
  };

  const handleCreateVehicle = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      await apiRequest('/admin/vehicles', {
        method: 'POST',
        token,
        body: {
          vehicleNumber: vehNumber,
          vehicleType: vehType,
          capacityKg: Number(vehCapacity) || 800,
          fuelType: vehFuel,
          hubCity: vehHub,
        },
      });
      setShowAddVehicle(false);
      setVehNumber('');
      await loadAll();
      toast.success('Vehicle registered', `${vehNumber.toUpperCase()} added to fleet.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to register vehicle.';
      toast.error('Vehicle registration failed', msg);
    }
  };

  const handleVehicleStatusChange = async (id: string, status: Vehicle['status']) => {
    if (!token) return;
    try {
      await apiRequest(`/admin/vehicles/${id}`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      await loadAll();
      toast.success('Vehicle updated', `Status changed to ${status.replace('_', ' ')}.`);
    } catch (err) {
      toast.error('Update failed', err instanceof Error ? err.message : 'Unable to update vehicle.');
    }
  };

  const handleCreateBranch = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      await apiRequest('/admin/branches', {
        method: 'POST',
        token,
        body: {
          name: brName,
          code: brCode,
          city: brCity,
          state: brState,
          managerName: brManager,
          phone: brPhone,
        },
      });
      setShowAddBranch(false);
      setBrName('');
      setBrCode('');
      setBrCity('');
      setBrState('');
      setBrManager('');
      setBrPhone('');
      await loadAll();
      toast.success('Branch created', `${brName} (${brCode.toUpperCase()}) is now active.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create branch.';
      toast.error('Branch creation failed', msg);
    }
  };

  const navItems = [
    { id: 'overview' as const, label: 'Overview & Charts', icon: BarChart3 },
    { id: 'shipments' as const, label: 'Manage Shipments', icon: Package },
    { id: 'customers' as const, label: 'Customers', icon: Users },
    { id: 'staff' as const, label: 'Delivery Fleet', icon: Truck },
    { id: 'vehicles' as const, label: 'Fleet Vehicles', icon: Truck },
    { id: 'branches' as const, label: 'Branches & Hubs', icon: Building2 },
  ];

  return (
    <div className="w-full px-4 py-8 sm:px-6 lg:px-10 xl:px-14">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="border-b border-slate-100 px-2 pb-4">
              <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
                Admin Control
              </p>
              <p className="mt-1 font-display text-lg font-bold text-slate-900 truncate">
                {user?.name}
              </p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>

            <nav className="mt-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#0B132B] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-orange-400' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-6 border-t border-slate-100 pt-4 space-y-2">
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create Dispatch Booking</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  onNavigate('home');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="space-y-6 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <p className="text-xs text-slate-500">
                Admin Console / {navItems.find((n) => n.id === section)?.label}
              </p>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {navItems.find((n) => n.id === section)?.label}
              </h1>
            </div>

            {section === 'staff' && (
              <button
                type="button"
                onClick={() => setShowAddStaff(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B132B] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                <span>Add Delivery Personnel</span>
              </button>
            )}
            {section === 'vehicles' && (
              <button
                type="button"
                onClick={() => setShowAddVehicle(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B132B] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                <span>Register Vehicle</span>
              </button>
            )}
            {section === 'branches' && (
              <button
                type="button"
                onClick={() => setShowAddBranch(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B132B] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                <span>Add Branch</span>
              </button>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              {error}
            </div>
          )}

          {loading && !overview ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-24 animate-pulse rounded-xl bg-white border border-slate-200" />
                ))}
              </div>
              <div className="h-64 animate-pulse rounded-2xl bg-white border border-slate-200" />
            </div>
          ) : (
            <>
              {/* OVERVIEW & CHARTS */}
              {section === 'overview' && overview && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-xs text-slate-500">Total Bookings</p>
                      <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        {overview.kpis.totalBookings}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-xs text-slate-500">Delivered Parcels</p>
                      <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                        {overview.kpis.deliveredParcels}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-xs text-slate-500">Pending &amp; In Transit</p>
                      <p className="mt-1 font-mono text-2xl font-bold text-orange-600 tabular-nums">
                        {overview.kpis.pendingParcels}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-xs text-slate-500">Gross Revenue</p>
                      <p className="mt-1 font-mono text-2xl font-bold text-blue-700 tabular-nums">
                        ${overview.kpis.totalRevenue.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <AdminCharts overview={overview} />

                  {/* Staff Performance & Branch-Wise Statistics */}
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          Branch-Wise Statistics
                        </h3>
                        <span className="font-mono text-xs text-slate-500">
                          Success Rate: {overview.kpis.deliverySuccessRate ?? 0}%
                        </span>
                      </div>
                      <div className="mt-3 divide-y divide-slate-100 text-xs">
                        {(overview.branchStats ?? []).slice(0, 5).map((b) => (
                          <div key={b.city} className="flex items-center justify-between py-2.5">
                            <div>
                              <p className="font-semibold text-slate-900">{b.city}</p>
                              <p className="text-[11px] text-slate-500">
                                {b.bookings} bookings · {b.delivered} delivered
                              </p>
                            </div>
                            <span className="font-mono font-semibold text-slate-900 tabular-nums">
                              ${b.revenue.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                      <div className="border-b border-slate-100 pb-3">
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          Courier Staff Performance
                        </h3>
                      </div>
                      {(overview.staffPerformance ?? []).length === 0 ? (
                        <p className="py-6 text-center text-xs text-slate-500">
                          No courier staff registered yet.
                        </p>
                      ) : (
                        <div className="mt-3 divide-y divide-slate-100 text-xs">
                          {(overview.staffPerformance ?? []).slice(0, 5).map((stf) => (
                            <div key={stf.id} className="flex items-center justify-between py-2.5">
                              <div>
                                <p className="font-semibold text-slate-900">{stf.name}</p>
                                <p className="text-[11px] text-slate-500">{stf.hubCity}</p>
                              </div>
                              <div className="text-right font-mono tabular-nums">
                                <p className="font-semibold text-emerald-700">
                                  {stf.completedCount} delivered
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {stf.activeCount} active
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* MANAGE SHIPMENTS */}
              {(section === 'shipments' || section === 'overview') && (
                <div className="space-y-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {section === 'overview' ? 'Recent Dispatch Queue' : 'All Shipments'}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={statusFilter}
                        onChange={(e) =>
                          setStatusFilter(e.target.value as 'ALL' | ShipmentStatus)
                        }
                        className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-700"
                      >
                        <option value="ALL">All Statuses</option>
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st.replaceAll('_', ' ')}
                          </option>
                        ))}
                      </select>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search tracking ID or city..."
                          className="h-9 w-52 rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleExportCsv}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export CSV</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                          <tr>
                            <th className="px-4 py-3">Tracking ID</th>
                            <th className="px-4 py-3">Route</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Assigned Courier</th>
                            <th className="px-4 py-3">Update Status</th>
                            <th className="px-4 py-3 text-right">Amount</th>
                            <th className="px-4 py-3 text-right">Remove</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {(section === 'overview'
                            ? filteredShipments.slice(0, 5)
                            : filteredShipments
                          ).map((s) => (
                            <tr key={s.id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3 font-mono font-semibold text-blue-700 tabular-nums whitespace-nowrap">
                                {s.trackingId}
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-medium text-slate-900">
                                  {s.pickupCity} → {s.deliveryCity}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {s.customerName} · {s.weightKg} kg
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <StatusLabel status={s.status} />
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  disabled={updatingId === s.id}
                                  value={s.assignedStaffId || ''}
                                  onChange={(e) =>
                                    handleUpdateShipment(s.id, {
                                      assignedStaffId: e.target.value,
                                    })
                                  }
                                  className="h-8 w-40 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-800"
                                >
                                  <option value="">Unassigned</option>
                                  {staffList.map((stf) => (
                                    <option key={stf.id} value={stf.id}>
                                      {stf.name} ({stf.hubCity || 'Hub'})
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  disabled={updatingId === s.id}
                                  value={s.status}
                                  onChange={(e) =>
                                    handleUpdateShipment(s.id, {
                                      status: e.target.value as ShipmentStatus,
                                    })
                                  }
                                  className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-800"
                                >
                                  {ALL_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st.replaceAll('_', ' ')}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                                ${s.totalCost.toFixed(2)}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {confirmDeleteId === s.id ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={updatingId === s.id}
                                      onClick={() => {
                                        setConfirmDeleteId(null);
                                        handleDeleteShipment(s.id);
                                      }}
                                      className="rounded-md bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedShipment(s)}
                                      aria-label={`View ${s.trackingId}`}
                                      className="mr-1 inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={updatingId === s.id}
                                      onClick={() => setConfirmDeleteId(s.id)}
                                      aria-label={`Delete ${s.trackingId}`}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* CUSTOMERS MANAGEMENT */}
              {section === 'customers' && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {customers.length === 0 ? (
                    <div className="p-10 text-center text-sm text-slate-500">
                      No registered customer accounts yet. Customers appear here once they sign up
                      through the Customer Portal.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                          <tr>
                            <th className="px-4 py-3">Customer</th>
                            <th className="px-4 py-3">Contact</th>
                            <th className="px-4 py-3 text-right">Bookings</th>
                            <th className="px-4 py-3">Account Status</th>
                            <th className="px-4 py-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {customers.map((c) => (
                            <tr key={c.id}>
                              <td className="px-4 py-3 font-semibold text-slate-900">{c.name}</td>
                              <td className="px-4 py-3 text-slate-600">
                                {c.email} · {c.phone}
                              </td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums">
                                {c.shipmentCount ?? 0}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`font-semibold ${
                                    c.status === 'active' ? 'text-emerald-700' : 'text-red-600'
                                  }`}
                                >
                                  {c.status === 'active' ? 'Active' : 'Suspended'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserStatus(c)}
                                  className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  {c.status === 'active' ? 'Suspend' : 'Reactivate'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* DELIVERY STAFF FLEET MANAGEMENT */}
              {section === 'staff' && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  {staffList.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                      <Truck className="h-9 w-9 text-slate-300" />
                      <p className="mt-3 text-sm font-semibold text-slate-900">
                        No delivery personnel registered yet
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Add a courier driver to assign shipments directly from the dispatch queue.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowAddStaff(true)}
                        className="mt-4 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                      >
                        Add First Courier Driver
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                          <tr>
                            <th className="px-4 py-3">Courier Name</th>
                            <th className="px-4 py-3">Vehicle &amp; Plate</th>
                            <th className="px-4 py-3">Hub City</th>
                            <th className="px-4 py-3 text-right">Assigned</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {staffList.map((stf) => (
                            <tr key={stf.id}>
                              <td className="px-4 py-3">
                                <p className="font-semibold text-slate-900">{stf.name}</p>
                                <p className="text-[11px] text-slate-500">{stf.email}</p>
                              </td>
                              <td className="px-4 py-3">
                                <p className="text-slate-800">{stf.vehicleType}</p>
                                <p className="font-mono text-[11px] text-slate-500">
                                  {stf.vehiclePlate}
                                </p>
                              </td>
                              <td className="px-4 py-3 text-slate-700">{stf.hubCity}</td>
                              <td className="px-4 py-3 text-right font-mono tabular-nums">
                                {stf.shipmentCount ?? 0}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`font-semibold ${
                                    stf.status === 'active' ? 'text-emerald-700' : 'text-red-600'
                                  }`}
                                >
                                  {stf.status === 'active' ? 'Active' : 'Suspended'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserStatus(stf)}
                                  className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  {stf.status === 'active' ? 'Suspend' : 'Activate'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
              {/* FLEET VEHICLES MANAGEMENT */}
              {section === 'vehicles' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <select
                      value={vehicleStatusFilter}
                      onChange={(e) => setVehicleStatusFilter(e.target.value as 'ALL' | Vehicle['status'])}
                      className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-700"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="available">Available</option>
                      <option value="in_use">In Use</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                    <input
                      type="text"
                      value={vehicleSearch}
                      onChange={(e) => setVehicleSearch(e.target.value)}
                      placeholder="Search plate, type, or hub..."
                      className="h-9 w-60 rounded-lg border border-slate-300 bg-white px-3 text-xs focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    {vehicles.length === 0 ? (
                      <div className="p-10 text-center text-xs text-slate-500">
                        No fleet vehicles registered yet. Click &ldquo;Register Vehicle&rdquo; to add one.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                            <tr>
                              <th className="px-4 py-3">Vehicle #</th>
                              <th className="px-4 py-3">Type &amp; Fuel</th>
                              <th className="px-4 py-3">Capacity</th>
                              <th className="px-4 py-3">Hub City</th>
                              <th className="px-4 py-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {vehicles
                              .filter((v) => {
                                if (vehicleStatusFilter !== 'ALL' && v.status !== vehicleStatusFilter) return false;
                                const q = vehicleSearch.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                  v.vehicleNumber.toLowerCase().includes(q) ||
                                  v.vehicleType.toLowerCase().includes(q) ||
                                  v.hubCity.toLowerCase().includes(q)
                                );
                              })
                              .map((v) => (
                                <tr key={v.id}>
                                  <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                                    {v.vehicleNumber}
                                  </td>
                                  <td className="px-4 py-3">
                                    {v.vehicleType} · <span className="text-slate-500">{v.fuelType}</span>
                                  </td>
                                  <td className="px-4 py-3 font-mono tabular-nums">{v.capacityKg} kg</td>
                                  <td className="px-4 py-3 text-slate-700">{v.hubCity}</td>
                                  <td className="px-4 py-3">
                                    <select
                                      value={v.status}
                                      onChange={(e) =>
                                        handleVehicleStatusChange(v.id, e.target.value as Vehicle['status'])
                                      }
                                      className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs"
                                    >
                                      <option value="available">Available</option>
                                      <option value="in_use">In Use</option>
                                      <option value="maintenance">Maintenance</option>
                                    </select>
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* BRANCHES MANAGEMENT */}
              {section === 'branches' && (
                <div className="space-y-4">
                  <input
                    type="text"
                    value={branchSearch}
                    onChange={(e) => setBranchSearch(e.target.value)}
                    placeholder="Search branch name, code, or city..."
                    className="h-9 w-64 rounded-lg border border-slate-300 bg-white px-3 text-xs focus:border-blue-600 focus:outline-none"
                  />
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    {branches.length === 0 ? (
                      <div className="p-10 text-center text-xs text-slate-500">
                        No branches created yet. Click &ldquo;Add Branch&rdquo; to register a hub.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                            <tr>
                              <th className="px-4 py-3">Code</th>
                              <th className="px-4 py-3">Branch Name</th>
                              <th className="px-4 py-3">Location</th>
                              <th className="px-4 py-3">Manager</th>
                              <th className="px-4 py-3">Phone</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {branches
                              .filter((b) => {
                                const q = branchSearch.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                  b.name.toLowerCase().includes(q) ||
                                  b.code.toLowerCase().includes(q) ||
                                  b.city.toLowerCase().includes(q)
                                );
                              })
                              .map((b) => (
                                <tr key={b.id}>
                                  <td className="px-4 py-3 font-mono font-semibold text-blue-700">{b.code}</td>
                                  <td className="px-4 py-3 font-semibold text-slate-900">{b.name}</td>
                                  <td className="px-4 py-3 text-slate-700">
                                    {b.city}{b.state ? `, ${b.state}` : ''}
                                  </td>
                                  <td className="px-4 py-3 text-slate-700">{b.managerName}</td>
                                  <td className="px-4 py-3 font-mono text-slate-600">{b.phone}</td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Shipment Detail & Proof of Delivery Modal */}
      {selectedShipment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setSelectedShipment(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6"
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs text-slate-500">Shipment Details</p>
                <div className="mt-1 flex items-center gap-3">
                  <h2 className="font-mono text-xl font-bold text-slate-900">
                    {selectedShipment.trackingId}
                  </h2>
                  <StatusLabel status={selectedShipment.status} />
                </div>
              </div>
              <button
                type="button"
                aria-label="Close details"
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
                    <strong>{selectedShipment.deliveryProof.recipientSignatureName}</strong>
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                    Delivered at:{' '}
                    {new Date(selectedShipment.deliveryProof.deliveredAt).toLocaleString('en-US')}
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
          </div>
        </div>
      )}

      {/* Register Vehicle Modal */}
      {showAddVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-900">Register Fleet Vehicle</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowAddVehicle(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateVehicle} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700">Vehicle Number / Plate</label>
                <input
                  type="text"
                  required
                  value={vehNumber}
                  onChange={(e) => setVehNumber(e.target.value)}
                  placeholder="SWF-EV-902"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">Vehicle Type</label>
                  <input
                    type="text"
                    required
                    value={vehType}
                    onChange={(e) => setVehType(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">Capacity (kg)</label>
                  <input
                    type="number"
                    required
                    min={50}
                    value={vehCapacity}
                    onChange={(e) => setVehCapacity(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">Fuel Type</label>
                  <select
                    value={vehFuel}
                    onChange={(e) => setVehFuel(e.target.value as Vehicle['fuelType'])}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5"
                  >
                    <option value="Electric">Electric</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Gasoline">Gasoline</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">Hub City</label>
                  <input
                    type="text"
                    required
                    value={vehHub}
                    onChange={(e) => setVehHub(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddVehicle(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B132B] px-4 py-2 font-semibold text-white hover:bg-blue-700"
                >
                  Save Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Branch Modal */}
      {showAddBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-900">Add Branch / Hub</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowAddBranch(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateBranch} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700">Branch Name</label>
                  <input
                    type="text"
                    required
                    value={brName}
                    onChange={(e) => setBrName(e.target.value)}
                    placeholder="Bay Area Central"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">Code</label>
                  <input
                    type="text"
                    required
                    value={brCode}
                    onChange={(e) => setBrCode(e.target.value)}
                    placeholder="SFO"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 font-mono uppercase"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">City</label>
                  <input
                    type="text"
                    required
                    value={brCity}
                    onChange={(e) => setBrCity(e.target.value)}
                    placeholder="San Francisco"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">State</label>
                  <input
                    type="text"
                    value={brState}
                    onChange={(e) => setBrState(e.target.value)}
                    placeholder="CA"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700">Manager</label>
                  <input
                    type="text"
                    value={brManager}
                    onChange={(e) => setBrManager(e.target.value)}
                    placeholder="Alex Rivera"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700">Phone</label>
                  <input
                    type="text"
                    value={brPhone}
                    onChange={(e) => setBrPhone(e.target.value)}
                    placeholder="+1 (415) 555-0100"
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddBranch(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B132B] px-4 py-2 font-semibold text-white hover:bg-blue-700"
                >
                  Create Branch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Delivery Staff Modal */}
      <AnimatePresence>
        {showAddStaff && (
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
              className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Add Delivery Personnel
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddStaff(false)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreateStaff} className="mt-4 space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                    <input
                      type="text"
                      required
                      value={staffName}
                      onChange={(e) => setStaffName(e.target.value)}
                      placeholder="Jordan Hayes"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Email</label>
                    <input
                      type="email"
                      required
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      placeholder="jordan@swiftship.pro"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Phone</label>
                    <input
                      type="tel"
                      required
                      value={staffPhone}
                      onChange={(e) => setStaffPhone(e.target.value)}
                      placeholder="+1 (415) 555-0188"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Hub City</label>
                    <input
                      type="text"
                      required
                      value={staffHub}
                      onChange={(e) => setStaffHub(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Vehicle</label>
                    <select
                      value={staffVehicle}
                      onChange={(e) => setStaffVehicle(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    >
                      <option value="Electric Cargo Van">Electric Cargo Van</option>
                      <option value="Sprinter Box Truck">Sprinter Box Truck</option>
                      <option value="Express Motorcycle">Express Motorcycle</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Plate / Unit ID
                    </label>
                    <input
                      type="text"
                      required
                      value={staffPlate}
                      onChange={(e) => setStaffPlate(e.target.value)}
                      placeholder="SWF-EV-209"
                      className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 font-mono text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Initial Password (min 6 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddStaff(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingStaff}
                    className="rounded-lg bg-[#0B132B] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {creatingStaff ? 'Creating...' : 'Create Staff Account'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

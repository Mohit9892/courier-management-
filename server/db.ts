import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { ShipmentModel, UserModel } from './models.ts';
import type {
  BranchRecord,
  ShipmentRecord,
  ShipmentStatus,
  UserRecord,
  UserRole,
  VehicleRecord,
} from './types.ts';

interface LocalDatabaseState {
  users: UserRecord[];
  shipments: ShipmentRecord[];
  vehicles: VehicleRecord[];
  branches: BranchRecord[];
  seeded: boolean;
}

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'swiftship-data')
  : path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'swiftship-db.json');

let useMongo = false;
let localState: LocalDatabaseState = {
  users: [],
  shipments: [],
  vehicles: [],
  branches: [],
  seeded: false,
};

function createSeedShipments(): ShipmentRecord[] {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
  const daysFromNow = (d: number) => new Date(now + d * 86400 * 1000).toISOString();

  return [
    {
      id: 'shp_seed_1',
      trackingId: 'SWF-849201',
      customerId: 'demo_client_1',
      customerName: 'Apex Medical Supply',
      assignedStaffId: null,
      assignedStaffName: null,
      senderName: 'Elena Vance',
      senderPhone: '+1 (415) 890-3321',
      senderEmail: 'logistics@apexmed.example.com',
      pickupAddress: '480 Townsend St, Suite 210',
      pickupCity: 'San Francisco, CA',
      receiverName: 'Dr. Marcus Chen',
      receiverPhone: '+1 (206) 412-9904',
      deliveryAddress: '1100 Madison St, Wing B',
      deliveryCity: 'Seattle, WA',
      parcelType: 'Fragile / Electronics',
      weightKg: 6.4,
      priority: 'Express',
      description: 'Diagnostic calibration sensors (shock-monitored)',
      insuredValue: 1800,
      baseRate: 24,
      weightCharge: 16.23,
      priorityFee: 26.15,
      insuranceFee: 27,
      tax: 7.47,
      totalCost: 100.85,
      status: 'OUT_FOR_DELIVERY',
      estimatedDeliveryDate: daysFromNow(0),
      timeline: [
        {
          status: 'BOOKING_CONFIRMED',
          title: 'Booking Confirmed',
          location: 'San Francisco, CA',
          note: 'Digital waybill generated and Express air slot reserved.',
          timestamp: hoursAgo(32),
          updatedBy: 'SwiftShip Dispatch',
        },
        {
          status: 'PICKED_UP',
          title: 'Picked Up from Sender',
          location: 'San Francisco Hub',
          note: 'Parcel scanned and sealed in cushioned protective crate.',
          timestamp: hoursAgo(27),
          updatedBy: 'Bay Area Fleet',
        },
        {
          status: 'IN_TRANSIT',
          title: 'In Transit to Destination Hub',
          location: 'Portland Regional Sortation',
          note: 'Departed Bay Area air corridor and cleared regional sorting.',
          timestamp: hoursAgo(12),
          updatedBy: 'Air Freight Linehaul',
        },
        {
          status: 'OUT_FOR_DELIVERY',
          title: 'Out for Delivery',
          location: 'Seattle Metro Hub',
          note: 'Loaded onto urban electric delivery van for morning drop-off.',
          timestamp: hoursAgo(2),
          updatedBy: 'Seattle Last-Mile',
        },
      ],
      createdAt: hoursAgo(32),
      updatedAt: hoursAgo(2),
    },
    {
      id: 'shp_seed_2',
      trackingId: 'SWF-731044',
      customerId: 'demo_client_2',
      customerName: 'Northstar Architecture',
      assignedStaffId: null,
      assignedStaffName: null,
      senderName: 'Julian Brooks',
      senderPhone: '+1 (212) 555-0194',
      senderEmail: 'studio@northstar.example.com',
      pickupAddress: '85 Broad St, Floor 14',
      pickupCity: 'New York, NY',
      receiverName: 'Clara Morales',
      receiverPhone: '+1 (617) 555-0148',
      deliveryAddress: '200 Clarendon St',
      deliveryCity: 'Boston, MA',
      parcelType: 'Document',
      weightKg: 1.2,
      priority: 'Same-Day',
      description: 'Signed structural blueprints & municipal permits',
      insuredValue: 250,
      baseRate: 9.5,
      weightCharge: 1.93,
      priorityFee: 15.43,
      insuranceFee: 3.75,
      tax: 2.45,
      totalCost: 33.06,
      status: 'DELIVERED',
      estimatedDeliveryDate: hoursAgo(4),
      timeline: [
        {
          status: 'BOOKING_CONFIRMED',
          title: 'Booking Confirmed',
          location: 'New York, NY',
          note: 'Same-Day priority courier scheduled.',
          timestamp: hoursAgo(18),
          updatedBy: 'SwiftShip Dispatch',
        },
        {
          status: 'PICKED_UP',
          title: 'Picked Up from Sender',
          location: 'Lower Manhattan Hub',
          note: 'Collected directly from reception desk.',
          timestamp: hoursAgo(16),
          updatedBy: 'NYC Express Courier',
        },
        {
          status: 'IN_TRANSIT',
          title: 'In Transit',
          location: 'I-95 Northeast Corridor',
          note: 'Priority rail-express transfer in progress.',
          timestamp: hoursAgo(11),
          updatedBy: 'Northeast Linehaul',
        },
        {
          status: 'OUT_FOR_DELIVERY',
          title: 'Out for Delivery',
          location: 'Boston Back Bay',
          note: 'Courier approaching recipient lobby.',
          timestamp: hoursAgo(6),
          updatedBy: 'Boston Courier',
        },
        {
          status: 'DELIVERED',
          title: 'Delivered',
          location: 'Boston, MA',
          note: 'Signed for by Clara Morales at front concierge.',
          timestamp: hoursAgo(5),
          updatedBy: 'Boston Courier',
        },
      ],
      createdAt: hoursAgo(18),
      updatedAt: hoursAgo(5),
    },
    {
      id: 'shp_seed_3',
      trackingId: 'SWF-558912',
      customerId: 'demo_client_1',
      customerName: 'Apex Medical Supply',
      assignedStaffId: null,
      assignedStaffName: null,
      senderName: 'Elena Vance',
      senderPhone: '+1 (415) 890-3321',
      senderEmail: 'logistics@apexmed.example.com',
      pickupAddress: '480 Townsend St, Suite 210',
      pickupCity: 'San Francisco, CA',
      receiverName: 'Daniel Park',
      receiverPhone: '+1 (312) 555-0177',
      deliveryAddress: '401 N Michigan Ave',
      deliveryCity: 'Chicago, IL',
      parcelType: 'Standard Parcel',
      weightKg: 9.5,
      priority: 'Standard',
      description: 'Clinical lab consumables (ambient)',
      insuredValue: 400,
      baseRate: 15,
      weightCharge: 24.75,
      priorityFee: 0,
      insuranceFee: 6,
      tax: 3.66,
      totalCost: 49.41,
      status: 'IN_TRANSIT',
      estimatedDeliveryDate: daysFromNow(2),
      timeline: [
        {
          status: 'BOOKING_CONFIRMED',
          title: 'Booking Confirmed',
          location: 'San Francisco, CA',
          note: 'Booking verified and manifest queued.',
          timestamp: hoursAgo(52),
          updatedBy: 'SwiftShip Dispatch',
        },
        {
          status: 'PICKED_UP',
          title: 'Picked Up from Sender',
          location: 'San Francisco Hub',
          note: 'Loaded onto midwest ground linehaul.',
          timestamp: hoursAgo(44),
          updatedBy: 'Bay Area Fleet',
        },
        {
          status: 'IN_TRANSIT',
          title: 'In Transit',
          location: 'Denver Automated Sortation',
          note: 'Passed automated scanner bay 4; departing for Chicago.',
          timestamp: hoursAgo(9),
          updatedBy: 'Mountain Hub Ops',
        },
      ],
      createdAt: hoursAgo(52),
      updatedAt: hoursAgo(9),
    },
    {
      id: 'shp_seed_4',
      trackingId: 'SWF-602190',
      customerId: 'demo_client_3',
      customerName: 'Kestrel Hardware Co.',
      assignedStaffId: null,
      assignedStaffName: null,
      senderName: 'Priya Nair',
      senderPhone: '+1 (512) 555-0133',
      senderEmail: 'ops@kestrelhw.example.com',
      pickupAddress: '901 E 6th St, Dock 3',
      pickupCity: 'Austin, TX',
      receiverName: 'Owen Gallagher',
      receiverPhone: '+1 (303) 555-0188',
      deliveryAddress: '1700 Lincoln St',
      deliveryCity: 'Denver, CO',
      parcelType: 'Heavy Freight',
      weightKg: 42.0,
      priority: 'Express',
      description: 'CNC aluminum enclosures (palletized box)',
      insuredValue: 2200,
      baseRate: 42,
      weightCharge: 87.15,
      priorityFee: 83.95,
      insuranceFee: 33,
      tax: 19.69,
      totalCost: 265.79,
      status: 'BOOKING_CONFIRMED',
      estimatedDeliveryDate: daysFromNow(2),
      timeline: [
        {
          status: 'BOOKING_CONFIRMED',
          title: 'Booking Confirmed',
          location: 'Austin, TX',
          note: 'Awaiting pickup dispatch assignment from Austin depot.',
          timestamp: hoursAgo(3),
          updatedBy: 'SwiftShip Dispatch',
        },
      ],
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(3),
    },
    {
      id: 'shp_seed_5',
      trackingId: 'SWF-419822',
      customerId: 'demo_client_3',
      customerName: 'Kestrel Hardware Co.',
      assignedStaffId: null,
      assignedStaffName: null,
      senderName: 'Priya Nair',
      senderPhone: '+1 (512) 555-0133',
      senderEmail: 'ops@kestrelhw.example.com',
      pickupAddress: '901 E 6th St, Dock 3',
      pickupCity: 'Austin, TX',
      receiverName: 'Hannah Sterling',
      receiverPhone: '+1 (404) 555-0121',
      deliveryAddress: '191 Peachtree St NE',
      deliveryCity: 'Atlanta, GA',
      parcelType: 'Standard Parcel',
      weightKg: 4.8,
      priority: 'Express',
      description: 'Precision brass fittings kit',
      insuredValue: 0,
      baseRate: 15,
      weightCharge: 11.83,
      priorityFee: 17.44,
      insuranceFee: 0,
      tax: 3.54,
      totalCost: 47.81,
      status: 'PICKED_UP',
      estimatedDeliveryDate: daysFromNow(1),
      timeline: [
        {
          status: 'BOOKING_CONFIRMED',
          title: 'Booking Confirmed',
          location: 'Austin, TX',
          note: 'Label printed and courier dispatched.',
          timestamp: hoursAgo(14),
          updatedBy: 'SwiftShip Dispatch',
        },
        {
          status: 'PICKED_UP',
          title: 'Picked Up from Sender',
          location: 'Austin South Terminal',
          note: 'Parcel scanned into outbound express cage.',
          timestamp: hoursAgo(7),
          updatedBy: 'Austin Fleet',
        },
      ],
      createdAt: hoursAgo(14),
      updatedAt: hoursAgo(7),
    },
    {
      id: 'shp_seed_6',
      trackingId: 'SWF-903415',
      customerId: 'demo_client_2',
      customerName: 'Northstar Architecture',
      assignedStaffId: null,
      assignedStaffName: null,
      senderName: 'Julian Brooks',
      senderPhone: '+1 (212) 555-0194',
      senderEmail: 'studio@northstar.example.com',
      pickupAddress: '85 Broad St, Floor 14',
      pickupCity: 'New York, NY',
      receiverName: 'Liam O’Connor',
      receiverPhone: '+1 (215) 555-0162',
      deliveryAddress: '1735 Market St',
      deliveryCity: 'Philadelphia, PA',
      parcelType: 'Fragile / Electronics',
      weightKg: 3.1,
      priority: 'Standard',
      description: 'Architectural scale acrylic model',
      insuredValue: 900,
      baseRate: 24,
      weightCharge: 7.15,
      priorityFee: 0,
      insuranceFee: 13.5,
      tax: 3.57,
      totalCost: 48.22,
      status: 'DELIVERED',
      estimatedDeliveryDate: hoursAgo(20),
      timeline: [
        {
          status: 'BOOKING_CONFIRMED',
          title: 'Booking Confirmed',
          location: 'New York, NY',
          note: 'Fragile handling protocol attached.',
          timestamp: hoursAgo(72),
          updatedBy: 'SwiftShip Dispatch',
        },
        {
          status: 'PICKED_UP',
          title: 'Picked Up from Sender',
          location: 'New York Hub',
          note: 'Loaded in upright cushioned rack.',
          timestamp: hoursAgo(64),
          updatedBy: 'NYC Express Courier',
        },
        {
          status: 'IN_TRANSIT',
          title: 'In Transit',
          location: 'Newark Sortation',
          note: 'Transferred to Philadelphia regional van.',
          timestamp: hoursAgo(40),
          updatedBy: 'Mid-Atlantic Linehaul',
        },
        {
          status: 'OUT_FOR_DELIVERY',
          title: 'Out for Delivery',
          location: 'Philadelphia Center City',
          note: 'Out on route 4.',
          timestamp: hoursAgo(26),
          updatedBy: 'Philly Courier',
        },
        {
          status: 'DELIVERED',
          title: 'Delivered',
          location: 'Philadelphia, PA',
          note: 'Delivered intact with photo proof.',
          timestamp: hoursAgo(22),
          updatedBy: 'Philly Courier',
        },
      ],
      createdAt: hoursAgo(72),
      updatedAt: hoursAgo(22),
    },
  ];
}

function loadLocalFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LocalDatabaseState>;
      localState = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        shipments: Array.isArray(parsed.shipments) ? parsed.shipments : [],
        vehicles: Array.isArray(parsed.vehicles) ? parsed.vehicles : [],
        branches: Array.isArray(parsed.branches) ? parsed.branches : [],
        seeded: Boolean(parsed.seeded),
      };
    } catch {
      localState = { users: [], shipments: [], vehicles: [], branches: [], seeded: false };
    }
  }

  if (!localState.seeded && localState.shipments.length === 0) {
    localState.shipments = createSeedShipments();
    localState.seeded = true;
    saveLocalFile();
  }
}

function saveLocalFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(localState, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export async function initDatabase(): Promise<{ engine: 'mongodb' | 'local' }> {
  const mongoUri = process.env.MONGODB_URI?.trim();
  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
      useMongo = true;
      const existingCount = await ShipmentModel.countDocuments();
      if (existingCount === 0) {
        await ShipmentModel.insertMany(createSeedShipments());
      }
      console.log('Connected to MongoDB database.');
      return { engine: 'mongodb' };
    } catch (err) {
      console.warn('MongoDB connection failed, falling back to local persistent JSON store:', err);
      useMongo = false;
    }
  }

  loadLocalFile();
  console.log('Using persistent local JSON database at data/swiftship-db.json');
  return { engine: 'local' };
}

export function getDatabaseEngine(): 'mongodb' | 'local' {
  return useMongo ? 'mongodb' : 'local';
}

export const db = {
  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (useMongo) {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return doc ?? null;
    }
    return localState.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  },

  async findUserById(id: string): Promise<UserRecord | null> {
    if (useMongo) {
      const doc = await UserModel.findOne({ id }).lean();
      return doc ?? null;
    }
    return localState.users.find((u) => u.id === id) ?? null;
  },

  async hasAdminUser(): Promise<boolean> {
    if (useMongo) {
      const count = await UserModel.countDocuments({ role: 'admin' });
      return count > 0;
    }
    return localState.users.some((u) => u.role === 'admin');
  },

  async listUsers(role?: UserRole): Promise<UserRecord[]> {
    if (useMongo) {
      const query = role ? { role } : {};
      return await UserModel.find(query).sort({ createdAt: -1 }).lean();
    }
    const list = role ? localState.users.filter((u) => u.role === role) : [...localState.users];
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createUser(user: UserRecord): Promise<UserRecord> {
    if (useMongo) {
      await UserModel.create(user);
      return user;
    }
    localState.users.push(user);
    saveLocalFile();
    return user;
  },

  async updateUserStatus(id: string, status: 'active' | 'suspended'): Promise<UserRecord | null> {
    if (useMongo) {
      const updated = await UserModel.findOneAndUpdate({ id }, { $set: { status } }, { new: true }).lean();
      return updated ?? null;
    }
    const idx = localState.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    localState.users[idx] = { ...localState.users[idx], status };
    saveLocalFile();
    return localState.users[idx];
  },

  async updateUserProfile(
    id: string,
    patch: Partial<Pick<UserRecord, 'name' | 'phone' | 'address' | 'vehicleType' | 'vehiclePlate' | 'hubCity'>>,
  ): Promise<UserRecord | null> {
    if (useMongo) {
      const updated = await UserModel.findOneAndUpdate({ id }, { $set: patch }, { new: true }).lean();
      return updated ?? null;
    }
    const idx = localState.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    localState.users[idx] = { ...localState.users[idx], ...patch };
    saveLocalFile();
    return localState.users[idx];
  },

  async listShipments(filter?: {
    customerId?: string;
    assignedStaffId?: string;
    status?: ShipmentStatus;
  }): Promise<ShipmentRecord[]> {
    if (useMongo) {
      const query: Record<string, string> = {};
      if (filter?.customerId) query.customerId = filter.customerId;
      if (filter?.assignedStaffId) query.assignedStaffId = filter.assignedStaffId;
      if (filter?.status) query.status = filter.status;
      return await ShipmentModel.find(query).sort({ createdAt: -1 }).lean();
    }

    return localState.shipments
      .filter((s) => {
        if (filter?.customerId && s.customerId !== filter.customerId) return false;
        if (filter?.assignedStaffId && s.assignedStaffId !== filter.assignedStaffId) return false;
        if (filter?.status && s.status !== filter.status) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async findShipmentById(id: string): Promise<ShipmentRecord | null> {
    if (useMongo) {
      const doc = await ShipmentModel.findOne({ id }).lean();
      return doc ?? null;
    }
    return localState.shipments.find((s) => s.id === id) ?? null;
  },

  async findShipmentByTrackingId(trackingId: string): Promise<ShipmentRecord | null> {
    const clean = trackingId.trim().toUpperCase();
    if (useMongo) {
      const doc = await ShipmentModel.findOne({ trackingId: clean }).lean();
      return doc ?? null;
    }
    return localState.shipments.find((s) => s.trackingId.toUpperCase() === clean) ?? null;
  },

  async createShipment(shipment: ShipmentRecord): Promise<ShipmentRecord> {
    if (useMongo) {
      await ShipmentModel.create(shipment);
      return shipment;
    }
    localState.shipments.unshift(shipment);
    saveLocalFile();
    return shipment;
  },

  async updateShipment(id: string, patch: Partial<ShipmentRecord>): Promise<ShipmentRecord | null> {
    if (useMongo) {
      const updated = await ShipmentModel.findOneAndUpdate(
        { id },
        { $set: patch },
        { new: true },
      ).lean();
      return updated ?? null;
    }
    const idx = localState.shipments.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    localState.shipments[idx] = { ...localState.shipments[idx], ...patch };
    saveLocalFile();
    return localState.shipments[idx];
  },

  async claimShipment(
    id: string,
    staffId: string,
    staffName: string,
  ): Promise<{ shipment: ShipmentRecord | null; conflict: boolean }> {
    const nowIso = new Date().toISOString();
    if (useMongo) {
      const updated = await ShipmentModel.findOneAndUpdate(
        {
          id,
          status: { $nin: ['CANCELLED', 'DELIVERED'] },
          $or: [{ assignedStaffId: null }, { assignedStaffId: staffId }],
        },
        {
          $set: {
            assignedStaffId: staffId,
            assignedStaffName: staffName,
            updatedAt: nowIso,
          },
        },
        { new: true },
      ).lean();
      if (updated) return { shipment: updated, conflict: false };
      const existing = await ShipmentModel.findOne({ id }).lean();
      if (!existing) return { shipment: null, conflict: false };
      return { shipment: existing, conflict: true };
    }

    const idx = localState.shipments.findIndex((s) => s.id === id);
    if (idx === -1) return { shipment: null, conflict: false };
    const existing = localState.shipments[idx];
    if (
      existing.status === 'CANCELLED' ||
      existing.status === 'DELIVERED' ||
      (existing.assignedStaffId && existing.assignedStaffId !== staffId)
    ) {
      return { shipment: existing, conflict: true };
    }
    localState.shipments[idx] = {
      ...existing,
      assignedStaffId: staffId,
      assignedStaffName: staffName,
      updatedAt: nowIso,
    };
    saveLocalFile();
    return { shipment: localState.shipments[idx], conflict: false };
  },

  async deleteShipment(id: string): Promise<boolean> {
    if (useMongo) {
      const result = await ShipmentModel.deleteOne({ id });
      return result.deletedCount > 0;
    }
    const before = localState.shipments.length;
    localState.shipments = localState.shipments.filter((s) => s.id !== id);
    if (localState.shipments.length !== before) {
      saveLocalFile();
      return true;
    }
    return false;
  },

  async listVehicles(): Promise<VehicleRecord[]> {
    return [...localState.vehicles].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createVehicle(vehicle: VehicleRecord): Promise<VehicleRecord> {
    localState.vehicles.unshift(vehicle);
    saveLocalFile();
    return vehicle;
  },

  async updateVehicle(id: string, patch: Partial<VehicleRecord>): Promise<VehicleRecord | null> {
    const idx = localState.vehicles.findIndex((v) => v.id === id);
    if (idx === -1) return null;
    localState.vehicles[idx] = { ...localState.vehicles[idx], ...patch };
    saveLocalFile();
    return localState.vehicles[idx];
  },

  async listBranches(): Promise<BranchRecord[]> {
    return [...localState.branches].sort((a, b) => a.name.localeCompare(b.name));
  },

  async createBranch(branch: BranchRecord): Promise<BranchRecord> {
    localState.branches.unshift(branch);
    saveLocalFile();
    return branch;
  },

  async updateBranch(id: string, patch: Partial<BranchRecord>): Promise<BranchRecord | null> {
    const idx = localState.branches.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    localState.branches[idx] = { ...localState.branches[idx], ...patch };
    saveLocalFile();
    return localState.branches[idx];
  },
};

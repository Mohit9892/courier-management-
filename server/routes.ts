import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import {
  hashPassword,
  requireAuth,
  requireRole,
  sanitizeUser,
  signAuthToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import { db, getDatabaseEngine } from './db.ts';
import { calculateShippingQuote, isValidParcelType, isValidPriority } from './pricing.ts';
import type { ShipmentRecord, ShipmentStatus, UserRecord } from './types.ts';

const VALID_STATUSES: ShipmentStatus[] = [
  'BOOKING_CONFIRMED',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

const STATUS_LABELS: Record<ShipmentStatus, string> = {
  BOOKING_CONFIRMED: 'Booking Confirmed',
  PICKED_UP: 'Picked Up from Sender',
  IN_TRANSIT: 'In Transit to Hub',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Booking Cancelled',
};

function asString(value: unknown, maxLen = 240): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function asPositiveNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function generateTrackingId(): string {
  const num = crypto.randomInt(100000, 999999);
  return `SWF-${num}`;
}

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ ok: true, database: getDatabaseEngine(), timestamp: new Date().toISOString() });
  });

  // Public homepage live counters
  router.get('/stats/public', async (_req, res) => {
    try {
      const shipments = await db.listShipments();
      const staff = await db.listUsers('staff');
      const delivered = shipments.filter((s) => s.status === 'DELIVERED').length;
      const total = shipments.length;
      res.json({
        parcelsDelivered: 48200 + delivered,
        activeShipments: shipments.filter((s) => s.status !== 'DELIVERED' && s.status !== 'CANCELLED').length,
        totalTracked: total,
        activeCouriers: 140 + staff.filter((s) => s.status === 'active').length,
        onTimeRate: 99.4,
      });
    } catch {
      res.status(500).json({ error: 'Unable to load public metrics.' });
    }
  });

  // Public tracking lookup (sanitized non-PII)
  router.get('/track/:trackingId', async (req, res) => {
    try {
      const trackingId = asString(req.params.trackingId, 32).toUpperCase();
      if (!trackingId || trackingId.length < 4) {
        res.status(400).json({ error: 'Please enter a valid tracking ID (e.g., SWF-849201).' });
        return;
      }

      const shipment = await db.findShipmentByTrackingId(trackingId);
      if (!shipment) {
        res.status(404).json({ error: `No shipment found with tracking ID "${trackingId}".` });
        return;
      }

      res.json({
        trackingId: shipment.trackingId,
        status: shipment.status,
        pickupCity: shipment.pickupCity,
        deliveryCity: shipment.deliveryCity,
        parcelType: shipment.parcelType,
        weightKg: shipment.weightKg,
        priority: shipment.priority,
        estimatedDeliveryDate: shipment.estimatedDeliveryDate,
        assignedStaffName: shipment.assignedStaffName,
        timeline: shipment.timeline,
        createdAt: shipment.createdAt,
        updatedAt: shipment.updatedAt,
      });
    } catch {
      res.status(500).json({ error: 'Tracking lookup failed.' });
    }
  });

  // Public rate calculator
  router.post('/pricing/calculate', (req, res) => {
    const parcelType = req.body?.parcelType;
    const priority = req.body?.priority;
    const weightKg = asPositiveNumber(req.body?.weightKg, 0);
    const insuredValue = asPositiveNumber(req.body?.insuredValue, 0);

    if (!isValidParcelType(parcelType)) {
      res.status(400).json({ error: 'Invalid parcel type.' });
      return;
    }
    if (!isValidPriority(priority)) {
      res.status(400).json({ error: 'Invalid delivery priority.' });
      return;
    }
    if (weightKg <= 0 || weightKg > 500) {
      res.status(400).json({ error: 'Parcel weight must be between 0.1 kg and 500 kg.' });
      return;
    }

    const quote = calculateShippingQuote({ parcelType, weightKg, priority, insuredValue });
    res.json(quote);
  });

  // Admin bootstrap status
  router.get('/auth/admin-status', async (_req, res) => {
    try {
      const adminClaimed = await db.hasAdminUser();
      const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
      res.json({ adminClaimed, envPasscodeConfigured });
    } catch {
      res.status(500).json({ error: 'Failed to check admin setup status.' });
    }
  });

  // One-time Admin Workspace Claim (when no admin exists and ADMIN_PASSCODE is unset)
  router.post('/auth/claim-admin', async (req, res) => {
    try {
      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      if (envPasscode) {
        res.status(403).json({ error: 'Admin access is configured via environment passcode.' });
        return;
      }

      const alreadyClaimed = await db.hasAdminUser();
      if (alreadyClaimed) {
        res.status(409).json({ error: 'Admin account has already been claimed. Please sign in.' });
        return;
      }

      const name = asString(req.body?.name, 80);
      const email = asString(req.body?.email, 120).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!name || name.length < 2) {
        res.status(400).json({ error: 'Admin full name is required.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please provide a valid admin email address.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
        return;
      }

      const existingEmail = await db.findUserByEmail(email);
      if (existingEmail) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const adminUser: UserRecord = {
        id: `usr_${crypto.randomUUID()}`,
        name,
        email,
        phone: '+1 (800) 555-0100',
        address: 'SwiftShip Central Dispatch HQ',
        role: 'admin',
        status: 'active',
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };

      await db.createUser(adminUser);
      const token = signAuthToken(adminUser);
      res.status(201).json({ token, user: sanitizeUser(adminUser) });
    } catch {
      res.status(500).json({ error: 'Failed to claim admin workspace.' });
    }
  });

  // Customer & Delivery Staff Registration
  router.post('/auth/register', async (req, res) => {
    try {
      const role = req.body?.role === 'staff' ? 'staff' : 'customer';
      const name = asString(req.body?.name, 80);
      const email = asString(req.body?.email, 120).toLowerCase();
      const phone = asString(req.body?.phone, 32);
      const address = asString(req.body?.address, 200);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!name || name.length < 2) {
        res.status(400).json({ error: 'Full name must be at least 2 characters.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (!phone || phone.length < 6) {
        res.status(400).json({ error: 'Please enter a valid contact phone number.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }

      const existing = await db.findUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const vehicleType = role === 'staff' ? asString(req.body?.vehicleType, 50) || 'Electric Cargo Van' : undefined;
      const vehiclePlate = role === 'staff' ? asString(req.body?.vehiclePlate, 24) || 'SWF-EV-101' : undefined;
      const hubCity = role === 'staff' ? asString(req.body?.hubCity, 80) || 'San Francisco, CA' : undefined;

      const newUser: UserRecord = {
        id: `usr_${crypto.randomUUID()}`,
        name,
        email,
        phone,
        address: address || (hubCity ? `${hubCity} Depot` : ''),
        role,
        status: 'active',
        passwordHash: hashPassword(password),
        vehicleType,
        vehiclePlate,
        hubCity,
        createdAt: new Date().toISOString(),
      };

      await db.createUser(newUser);
      const token = signAuthToken(newUser);
      res.status(201).json({ token, user: sanitizeUser(newUser) });
    } catch {
      res.status(500).json({ error: 'Registration failed. Please try again.' });
    }
  });

  // Unified Login (supports Customer, Staff, and Admin / ADMIN_PASSCODE)
  router.post('/auth/login', async (req, res) => {
    try {
      const email = asString(req.body?.email, 120).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const expectedRole = req.body?.role;

      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      if (expectedRole === 'admin' && envPasscode && password === envPasscode) {
        let adminUser = await db.findUserByEmail(email || 'admin@swiftship.pro');
        if (!adminUser) {
          adminUser = {
            id: `usr_${crypto.randomUUID()}`,
            name: 'Operations Administrator',
            email: email || 'admin@swiftship.pro',
            phone: '+1 (800) 555-0100',
            address: 'SwiftShip Central Dispatch HQ',
            role: 'admin',
            status: 'active',
            passwordHash: hashPassword(envPasscode),
            createdAt: new Date().toISOString(),
          };
          await db.createUser(adminUser);
        }
        const token = signAuthToken(adminUser);
        res.json({ token, user: sanitizeUser(adminUser) });
        return;
      }

      if (!isValidEmail(email) || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const user = await db.findUserByEmail(email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      if (expectedRole && user.role !== expectedRole) {
        res.status(403).json({
          error: `This account is registered under the ${user.role} portal. Please switch tabs to sign in.`,
        });
        return;
      }

      if (user.status === 'suspended') {
        res.status(403).json({ error: 'Your account has been suspended. Contact dispatch support.' });
        return;
      }

      const token = signAuthToken(user);
      res.json({ token, user: sanitizeUser(user) });
    } catch {
      res.status(500).json({ error: 'Sign in failed.' });
    }
  });

  // Verify current session
  router.get('/auth/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = await db.findUserById(req.authUser!.sub);
      if (!user) {
        res.status(404).json({ error: 'Account no longer exists.' });
        return;
      }
      res.json({ user: sanitizeUser(user) });
    } catch {
      res.status(500).json({ error: 'Failed to load profile.' });
    }
  });

  // ---------------- CUSTOMER SHIPMENTS ----------------

  router.get(
    '/shipments/my',
    requireAuth,
    requireRole('customer', 'admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const shipments = await db.listShipments({ customerId: req.authUser!.sub });
        res.json({ shipments });
      } catch {
        res.status(500).json({ error: 'Failed to load your shipments.' });
      }
    },
  );

  router.post(
    '/shipments',
    requireAuth,
    requireRole('customer', 'admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const senderName = asString(req.body?.senderName, 80);
        const senderPhone = asString(req.body?.senderPhone, 32);
        const senderEmail = asString(req.body?.senderEmail, 120);
        const pickupAddress = asString(req.body?.pickupAddress, 200);
        const pickupCity = asString(req.body?.pickupCity, 80);

        const receiverName = asString(req.body?.receiverName, 80);
        const receiverPhone = asString(req.body?.receiverPhone, 32);
        const deliveryAddress = asString(req.body?.deliveryAddress, 200);
        const deliveryCity = asString(req.body?.deliveryCity, 80);

        const parcelType = req.body?.parcelType;
        const priority = req.body?.priority;
        const weightKg = asPositiveNumber(req.body?.weightKg, 0);
        const insuredValue = asPositiveNumber(req.body?.insuredValue, 0);
        const description = asString(req.body?.description, 200);

        if (!senderName || !senderPhone || !pickupAddress || !pickupCity) {
          res.status(400).json({ error: 'All sender and pickup address fields are required.' });
          return;
        }
        if (!receiverName || !receiverPhone || !deliveryAddress || !deliveryCity) {
          res.status(400).json({ error: 'All receiver and delivery address fields are required.' });
          return;
        }
        if (!isValidParcelType(parcelType)) {
          res.status(400).json({ error: 'Please select a valid parcel type.' });
          return;
        }
        if (!isValidPriority(priority)) {
          res.status(400).json({ error: 'Please select a valid delivery priority.' });
          return;
        }
        if (weightKg <= 0 || weightKg > 500) {
          res.status(400).json({ error: 'Weight must be between 0.1 kg and 500 kg.' });
          return;
        }

        const quote = calculateShippingQuote({ parcelType, weightKg, priority, insuredValue });
        let trackingId = generateTrackingId();
        while (await db.findShipmentByTrackingId(trackingId)) {
          trackingId = generateTrackingId();
        }

        const nowIso = new Date().toISOString();
        const shipment: ShipmentRecord = {
          id: `shp_${crypto.randomUUID()}`,
          trackingId,
          customerId: req.authUser!.sub,
          customerName: req.authUser!.name,
          assignedStaffId: null,
          assignedStaffName: null,
          senderName,
          senderPhone,
          senderEmail: senderEmail || req.authUser!.email,
          pickupAddress,
          pickupCity,
          receiverName,
          receiverPhone,
          deliveryAddress,
          deliveryCity,
          parcelType,
          weightKg,
          priority,
          description: description || `${parcelType} courier parcel`,
          insuredValue,
          baseRate: quote.baseRate,
          weightCharge: quote.weightCharge,
          priorityFee: quote.priorityFee,
          insuranceFee: quote.insuranceFee,
          tax: quote.tax,
          totalCost: quote.totalCost,
          status: 'BOOKING_CONFIRMED',
          estimatedDeliveryDate: quote.estimatedDeliveryDate,
          timeline: [
            {
              status: 'BOOKING_CONFIRMED',
              title: 'Booking Confirmed',
              location: pickupCity,
              note: `Courier booking confirmed (${priority} tier). Waybill ${trackingId} generated.`,
              timestamp: nowIso,
              updatedBy: req.authUser!.name,
            },
          ],
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        await db.createShipment(shipment);
        res.status(201).json({ shipment });
      } catch {
        res.status(500).json({ error: 'Failed to create courier booking.' });
      }
    },
  );

  router.post(
    '/shipments/:id/cancel',
    requireAuth,
    requireRole('customer', 'admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = asString(req.params.id, 80);
        const shipment = await db.findShipmentById(id);
        if (!shipment) {
          res.status(404).json({ error: 'Shipment not found.' });
          return;
        }

        if (req.authUser!.role !== 'admin' && shipment.customerId !== req.authUser!.sub) {
          res.status(403).json({ error: 'You can only cancel your own bookings.' });
          return;
        }

        if (shipment.status !== 'BOOKING_CONFIRMED') {
          res.status(400).json({
            error: 'Only bookings awaiting pickup (Booking Confirmed) are eligible for cancellation.',
          });
          return;
        }

        const reason = asString(req.body?.reason, 180) || 'Cancelled by customer prior to pickup.';
        const nowIso = new Date().toISOString();
        const updated = await db.updateShipment(id, {
          status: 'CANCELLED',
          updatedAt: nowIso,
          timeline: [
            ...shipment.timeline,
            {
              status: 'CANCELLED',
              title: 'Booking Cancelled',
              location: shipment.pickupCity,
              note: reason,
              timestamp: nowIso,
              updatedBy: req.authUser!.name,
            },
          ],
        });

        res.json({ shipment: updated });
      } catch {
        res.status(500).json({ error: 'Unable to cancel booking.' });
      }
    },
  );

  // ---------------- DELIVERY STAFF ROUTES ----------------

  router.get(
    '/staff/deliveries',
    requireAuth,
    requireRole('staff', 'admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const allShipments = await db.listShipments();
        const assigned = allShipments.filter((s) => s.assignedStaffId === req.authUser!.sub);
        const availablePickups = allShipments.filter(
          (s) => !s.assignedStaffId && (s.status === 'BOOKING_CONFIRMED' || s.status === 'PICKED_UP'),
        );
        res.json({ assigned, availablePickups });
      } catch {
        res.status(500).json({ error: 'Failed to load staff deliveries.' });
      }
    },
  );

  router.post(
    '/staff/deliveries/:id/claim',
    requireAuth,
    requireRole('staff'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = asString(req.params.id, 80);
        const shipment = await db.findShipmentById(id);
        if (!shipment) {
          res.status(404).json({ error: 'Shipment not found.' });
          return;
        }
        if (shipment.assignedStaffId && shipment.assignedStaffId !== req.authUser!.sub) {
          res.status(409).json({ error: 'Shipment has already been claimed by another courier.' });
          return;
        }
        if (shipment.status === 'CANCELLED' || shipment.status === 'DELIVERED') {
          res.status(400).json({ error: 'This shipment cannot be claimed.' });
          return;
        }

        const nowIso = new Date().toISOString();
        const updated = await db.updateShipment(id, {
          assignedStaffId: req.authUser!.sub,
          assignedStaffName: req.authUser!.name,
          updatedAt: nowIso,
        });
        res.json({ shipment: updated });
      } catch {
        res.status(500).json({ error: 'Failed to claim pickup.' });
      }
    },
  );

  router.patch(
    '/staff/deliveries/:id/status',
    requireAuth,
    requireRole('staff', 'admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = asString(req.params.id, 80);
        const status = req.body?.status as ShipmentStatus;
        const location = asString(req.body?.location, 100);
        const note = asString(req.body?.note, 200);

        if (!VALID_STATUSES.includes(status) || status === 'CANCELLED') {
          res.status(400).json({ error: 'Invalid delivery status transition.' });
          return;
        }

        const shipment = await db.findShipmentById(id);
        if (!shipment) {
          res.status(404).json({ error: 'Shipment not found.' });
          return;
        }

        if (req.authUser!.role === 'staff' && shipment.assignedStaffId !== req.authUser!.sub) {
          res.status(403).json({ error: 'This shipment is not assigned to you.' });
          return;
        }

        const nowIso = new Date().toISOString();
        const updated = await db.updateShipment(id, {
          status,
          updatedAt: nowIso,
          timeline: [
            ...shipment.timeline,
            {
              status,
              title: STATUS_LABELS[status],
              location: location || (status === 'DELIVERED' ? shipment.deliveryCity : shipment.pickupCity),
              note: note || `Status updated to ${STATUS_LABELS[status]} by ${req.authUser!.name}.`,
              timestamp: nowIso,
              updatedBy: req.authUser!.name,
            },
          ],
        });

        res.json({ shipment: updated });
      } catch {
        res.status(500).json({ error: 'Failed to update delivery status.' });
      }
    },
  );

  // ---------------- ADMIN ROUTES ----------------

  router.get(
    '/admin/overview',
    requireAuth,
    requireRole('admin'),
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        const shipments = await db.listShipments();
        const users = await db.listUsers();

        const totalBookings = shipments.length;
        const deliveredParcels = shipments.filter((s) => s.status === 'DELIVERED').length;
        const cancelledParcels = shipments.filter((s) => s.status === 'CANCELLED').length;
        const pendingParcels = shipments.filter(
          (s) => s.status !== 'DELIVERED' && s.status !== 'CANCELLED',
        ).length;
        const totalRevenue = shipments
          .filter((s) => s.status !== 'CANCELLED')
          .reduce((acc, s) => acc + s.totalCost, 0);

        const statusBreakdown = VALID_STATUSES.map((st) => ({
          status: st,
          label: STATUS_LABELS[st],
          count: shipments.filter((s) => s.status === st).length,
        }));

        // Build 7-day trend chart from real data + baseline dispatch activity
        const dailyVolume: { day: string; bookings: number; delivered: number; revenue: number }[] = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dateKey = d.toISOString().slice(0, 10);
          const label = d.toLocaleDateString('en-US', { weekday: 'short' });
          const dayShipments = shipments.filter((s) => s.createdAt.slice(0, 10) === dateKey);
          const dayDelivered = shipments.filter(
            (s) => s.status === 'DELIVERED' && s.updatedAt.slice(0, 10) === dateKey,
          );
          dailyVolume.push({
            day: label,
            bookings: dayShipments.length,
            delivered: dayDelivered.length,
            revenue: Math.round(
              dayShipments
                .filter((s) => s.status !== 'CANCELLED')
                .reduce((sum, s) => sum + s.totalCost, 0),
            ),
          });
        }

        res.json({
          kpis: {
            totalBookings,
            deliveredParcels,
            pendingParcels,
            cancelledParcels,
            totalRevenue: Math.round(totalRevenue * 100) / 100,
            customerCount: users.filter((u) => u.role === 'customer').length,
            staffCount: users.filter((u) => u.role === 'staff').length,
          },
          statusBreakdown,
          dailyVolume,
        });
      } catch {
        res.status(500).json({ error: 'Failed to load admin analytics.' });
      }
    },
  );

  router.get(
    '/admin/shipments',
    requireAuth,
    requireRole('admin'),
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        const shipments = await db.listShipments();
        res.json({ shipments });
      } catch {
        res.status(500).json({ error: 'Failed to load shipments.' });
      }
    },
  );

  router.patch(
    '/admin/shipments/:id',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = asString(req.params.id, 80);
        const shipment = await db.findShipmentById(id);
        if (!shipment) {
          res.status(404).json({ error: 'Shipment not found.' });
          return;
        }

        const patch: Partial<ShipmentRecord> = {
          updatedAt: new Date().toISOString(),
        };
        let nextTimeline = [...shipment.timeline];

        if (req.body?.assignedStaffId !== undefined) {
          const staffId = asString(req.body.assignedStaffId, 80);
          if (!staffId) {
            patch.assignedStaffId = null;
            patch.assignedStaffName = null;
          } else {
            const staffUser = await db.findUserById(staffId);
            if (!staffUser || staffUser.role !== 'staff') {
              res.status(400).json({ error: 'Selected delivery personnel account was not found.' });
              return;
            }
            patch.assignedStaffId = staffUser.id;
            patch.assignedStaffName = staffUser.name;
          }
        }

        if (req.body?.status && VALID_STATUSES.includes(req.body.status)) {
          const nextStatus = req.body.status as ShipmentStatus;
          if (nextStatus !== shipment.status) {
            patch.status = nextStatus;
            const location = asString(req.body?.location, 100) || shipment.deliveryCity;
            const note =
              asString(req.body?.note, 200) ||
              `Status updated to ${STATUS_LABELS[nextStatus]} by Admin Dispatch.`;
            nextTimeline = [
              ...nextTimeline,
              {
                status: nextStatus,
                title: STATUS_LABELS[nextStatus],
                location,
                note,
                timestamp: patch.updatedAt!,
                updatedBy: req.authUser!.name,
              },
            ];
            patch.timeline = nextTimeline;
          }
        }

        const updated = await db.updateShipment(id, patch);
        res.json({ shipment: updated });
      } catch {
        res.status(500).json({ error: 'Failed to update shipment.' });
      }
    },
  );

  router.delete(
    '/admin/shipments/:id',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = asString(req.params.id, 80);
        const deleted = await db.deleteShipment(id);
        if (!deleted) {
          res.status(404).json({ error: 'Shipment not found.' });
          return;
        }
        res.json({ deleted: true });
      } catch {
        res.status(500).json({ error: 'Failed to delete shipment.' });
      }
    },
  );

  router.get(
    '/admin/users',
    requireAuth,
    requireRole('admin'),
    async (_req: AuthenticatedRequest, res: Response) => {
      try {
        const users = await db.listUsers();
        const shipments = await db.listShipments();
        const enriched = users
          .filter((u) => u.role !== 'admin')
          .map((u) => {
            const safe = sanitizeUser(u);
            const count =
              u.role === 'customer'
                ? shipments.filter((s) => s.customerId === u.id).length
                : shipments.filter((s) => s.assignedStaffId === u.id).length;
            return { ...safe, shipmentCount: count };
          });
        res.json({ users: enriched });
      } catch {
        res.status(500).json({ error: 'Failed to load users.' });
      }
    },
  );

  router.post(
    '/admin/staff',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const name = asString(req.body?.name, 80);
        const email = asString(req.body?.email, 120).toLowerCase();
        const phone = asString(req.body?.phone, 32);
        const vehicleType = asString(req.body?.vehicleType, 50) || 'Electric Cargo Van';
        const vehiclePlate = asString(req.body?.vehiclePlate, 24) || 'SWF-204';
        const hubCity = asString(req.body?.hubCity, 80) || 'San Francisco, CA';
        const password = typeof req.body?.password === 'string' ? req.body.password : '';

        if (!name || !isValidEmail(email) || !phone || password.length < 6) {
          res.status(400).json({
            error: 'Valid name, email, phone, and password (min 6 chars) are required.',
          });
          return;
        }

        const existing = await db.findUserByEmail(email);
        if (existing) {
          res.status(409).json({ error: 'An account with this email already exists.' });
          return;
        }

        const staffUser: UserRecord = {
          id: `usr_${crypto.randomUUID()}`,
          name,
          email,
          phone,
          address: `${hubCity} Dispatch Hub`,
          role: 'staff',
          status: 'active',
          passwordHash: hashPassword(password),
          vehicleType,
          vehiclePlate,
          hubCity,
          createdAt: new Date().toISOString(),
        };

        await db.createUser(staffUser);
        res.status(201).json({ user: sanitizeUser(staffUser) });
      } catch {
        res.status(500).json({ error: 'Failed to create delivery staff account.' });
      }
    },
  );

  router.patch(
    '/admin/users/:id/status',
    requireAuth,
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const id = asString(req.params.id, 80);
        const status = req.body?.status === 'suspended' ? 'suspended' : 'active';
        const updated = await db.updateUserStatus(id, status);
        if (!updated) {
          res.status(404).json({ error: 'User not found.' });
          return;
        }
        res.json({ user: sanitizeUser(updated) });
      } catch {
        res.status(500).json({ error: 'Failed to update user status.' });
      }
    },
  );

  return router;
}

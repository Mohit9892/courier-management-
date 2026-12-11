import mongoose, { Schema, type Model } from 'mongoose';
import type { ShipmentRecord, UserRecord } from './types.ts';

const UserSchema = new Schema<UserRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    role: { type: String, enum: ['customer', 'staff', 'admin'], required: true },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    passwordHash: { type: String, required: true },
    vehicleType: { type: String },
    vehiclePlate: { type: String },
    hubCity: { type: String },
    createdAt: { type: String, required: true },
  },
  { versionKey: false },
);

const TimelineEventSchema = new Schema(
  {
    status: { type: String, required: true },
    title: { type: String, required: true },
    location: { type: String, required: true },
    note: { type: String, required: true },
    timestamp: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  { _id: false },
);

const ShipmentSchema = new Schema<ShipmentRecord>(
  {
    id: { type: String, required: true, unique: true, index: true },
    trackingId: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    assignedStaffId: { type: String, default: null, index: true },
    assignedStaffName: { type: String, default: null },
    senderName: { type: String, required: true },
    senderPhone: { type: String, required: true },
    senderEmail: { type: String, required: true },
    pickupAddress: { type: String, required: true },
    pickupCity: { type: String, required: true },
    receiverName: { type: String, required: true },
    receiverPhone: { type: String, required: true },
    deliveryAddress: { type: String, required: true },
    deliveryCity: { type: String, required: true },
    parcelType: {
      type: String,
      enum: ['Document', 'Standard Parcel', 'Fragile / Electronics', 'Heavy Freight'],
      required: true,
    },
    weightKg: { type: Number, required: true },
    priority: { type: String, enum: ['Standard', 'Express', 'Same-Day'], required: true },
    description: { type: String, default: '' },
    insuredValue: { type: Number, default: 0 },
    baseRate: { type: Number, required: true },
    weightCharge: { type: Number, required: true },
    priorityFee: { type: Number, required: true },
    insuranceFee: { type: Number, required: true },
    tax: { type: Number, required: true },
    totalCost: { type: Number, required: true },
    status: {
      type: String,
      enum: [
        'BOOKING_CONFIRMED',
        'PICKED_UP',
        'IN_TRANSIT',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'CANCELLED',
      ],
      required: true,
    },
    estimatedDeliveryDate: { type: String, required: true },
    timeline: { type: [TimelineEventSchema], default: [] },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false },
);

export const UserModel: Model<UserRecord> =
  (mongoose.models.User as Model<UserRecord>) || mongoose.model<UserRecord>('User', UserSchema);

export const ShipmentModel: Model<ShipmentRecord> =
  (mongoose.models.Shipment as Model<ShipmentRecord>) ||
  mongoose.model<ShipmentRecord>('Shipment', ShipmentSchema);

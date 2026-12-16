export type UserRole = 'customer' | 'staff' | 'admin';

export type AccountStatus = 'active' | 'suspended';

export type ShipmentStatus =
  | 'BOOKING_CONFIRMED'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export type ParcelType =
  | 'Document'
  | 'Standard Parcel'
  | 'Fragile / Electronics'
  | 'Heavy Freight';

export type DeliveryPriority = 'Standard' | 'Express' | 'Same-Day';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  status: AccountStatus;
  passwordHash: string;
  vehicleType?: string;
  vehiclePlate?: string;
  hubCity?: string;
  createdAt: string;
}

export type PublicUser = Omit<UserRecord, 'passwordHash'>;

export interface TimelineEvent {
  status: ShipmentStatus;
  title: string;
  location: string;
  note: string;
  timestamp: string;
  updatedBy: string;
}

export interface ShipmentRecord {
  id: string;
  trackingId: string;
  customerId: string;
  customerName: string;
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  senderName: string;
  senderPhone: string;
  senderEmail: string;
  pickupAddress: string;
  pickupCity: string;
  receiverName: string;
  receiverPhone: string;
  deliveryAddress: string;
  deliveryCity: string;
  parcelType: ParcelType;
  weightKg: number;
  priority: DeliveryPriority;
  description: string;
  insuredValue: number;
  baseRate: number;
  weightCharge: number;
  priorityFee: number;
  insuranceFee: number;
  tax: number;
  totalCost: number;
  status: ShipmentStatus;
  estimatedDeliveryDate: string;
  deliveryProof?: {
    recipientSignatureName: string;
    deliveredAt: string;
    note?: string;
  };
  timeline: TimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface VehicleRecord {
  id: string;
  vehicleNumber: string;
  vehicleType: string;
  capacityKg: number;
  fuelType: 'Electric' | 'Diesel' | 'Hybrid' | 'Gasoline';
  status: 'available' | 'in_use' | 'maintenance';
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  hubCity: string;
  lastMaintenanceDate: string;
  createdAt: string;
}

export interface BranchRecord {
  id: string;
  name: string;
  code: string;
  city: string;
  state: string;
  managerName: string;
  phone: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface PricingQuote {
  baseRate: number;
  weightCharge: number;
  priorityFee: number;
  insuranceFee: number;
  tax: number;
  totalCost: number;
  estimatedDeliveryDate: string;
  transitWindowLabel: string;
}

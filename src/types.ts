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

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  status: AccountStatus;
  vehicleType?: string;
  vehiclePlate?: string;
  hubCity?: string;
  createdAt: string;
  shipmentCount?: number;
}

export interface TimelineEvent {
  status: ShipmentStatus;
  title: string;
  location: string;
  note: string;
  timestamp: string;
  updatedBy: string;
}

export interface Shipment {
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

export interface Vehicle {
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

export interface Branch {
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

export interface PublicTrackResult {
  trackingId: string;
  status: ShipmentStatus;
  pickupCity: string;
  deliveryCity: string;
  parcelType: ParcelType;
  weightKg: number;
  priority: DeliveryPriority;
  estimatedDeliveryDate: string;
  assignedStaffName: string | null;
  timeline: TimelineEvent[];
  createdAt: string;
  updatedAt: string;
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

export interface PublicStats {
  parcelsDelivered: number;
  activeShipments: number;
  totalTracked: number;
  activeCouriers: number;
  onTimeRate: number;
}

export interface AdminOverview {
  kpis: {
    totalBookings: number;
    deliveredParcels: number;
    pendingParcels: number;
    cancelledParcels: number;
    totalRevenue: number;
    deliverySuccessRate: number;
    customerCount: number;
    staffCount: number;
  };
  statusBreakdown: {
    status: ShipmentStatus;
    label: string;
    count: number;
  }[];
  dailyVolume: {
    day: string;
    bookings: number;
    delivered: number;
    revenue: number;
  }[];
  staffPerformance: {
    id: string;
    name: string;
    hubCity: string;
    assignedCount: number;
    completedCount: number;
    activeCount: number;
  }[];
  branchStats: {
    city: string;
    bookings: number;
    delivered: number;
    revenue: number;
  }[];
}

export type AppView =
  | 'home'
  | 'track'
  | 'book'
  | 'auth'
  | 'customer-dashboard'
  | 'staff-dashboard'
  | 'admin-dashboard';

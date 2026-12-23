export type StaffRole =
  | 'super_admin'
  | 'owner'
  | 'manager'
  | 'cashier'
  | 'captain'
  | 'waiter'
  | 'delivery_boy'
  | 'kitchen'
  | 'host';

export interface SaasTenantRecord {
  propertyId: string;
  restaurantName: string;
  tradeName: string;
  ownerName: string;
  ownerEmail: string;
  ownerLoginId: string;
  plan: 'STARTER' | 'PRO' | 'ENTERPRISE';
  subscriptionStatus: 'ACTIVE' | 'TRIAL' | 'SUSPENDED' | 'EXPIRED';
  maxTables: number;
  maxStaff: number;
  websiteDomain: string;
  expiresAt: string;
  createdAt: string;
}

export interface StaffUser {
  id: string;
  username: string;
  password: string;
  fullName: string;
  role: StaffRole;
  pinCode: string;
  isActive: boolean;
}

export interface PropertySettings {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  gstin: string;
  fssaiNo: string;
  currency: string;
  invoicePrefix: string;
  whatsappConnected: boolean;
  whatsappNumber: string;
  planName: string;
  planExpiry: string;
}

export interface FloorArea {
  id: string;
  name: string;
  sortOrder: number;
}

export type TableStatus = 'available' | 'running' | 'pending_tender' | 'merged';

export interface DiningTable {
  id: string;
  areaId: string;
  tableName: string;
  pax: number;
  description: string;
  status: TableStatus;
  mergedFromIds?: string[];
  isActive: boolean;
}

export interface MenuHead {
  group?: string;
  onlineHeadId?: string;
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface TaxComponent {
  name: string;
  rate: number;
}

export interface TaxRule {
  id: string;
  name: string;
  totalRatePct: number;
  components: TaxComponent[];
  isActive: boolean;
}

export interface ItemVariation {
  id: string;
  name: string;
  pricePos: number; // in rupees
  priceOnline: number;
  isDefault?: boolean;
  isActive?: boolean;
}

export interface AddonOption {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
}

export interface AddonGroup {
  id: string;
  name: string;
  minSelect: number;
  maxSelect: number;
  options: AddonOption[];
}

export type DietType = 'veg' | 'non_veg' | 'egg' | 'other';
export type TaxType = 'inclusive' | 'exclusive' | 'no_tax';

export interface MenuItem {
  id: string;
  menuHeadId: string;
  itemName: string;
  itemCode: string;
  hsnCode: string;
  pricePos: number;
  priceOnline: number;
  taxRuleId: string;
  taxType: TaxType;
  itemType: DietType;
  description: string;
  imageUrl?: string;
  isPopular: boolean;
  ignoreSellingReport: boolean;
  inStock: boolean;
  disabledFrom?: string;
  disabledUntil?: string;
  isActive: boolean;
  variations?: ItemVariation[];
  addonGroupIds?: string[];
}

export interface DiscountRule {
  id: string;
  code: string;
  name: string;
  discountType: 'pct' | 'fixed';
  value: number;
  channel: 'pos' | 'online' | 'all';
  scope: 'all' | 'item' | 'category';
  isActive: boolean;
}

export interface Customer {
  id: string;
  mobile: string;
  name: string;
  email: string;
  address: string;
  gstNo: string;
  birthDate: string;
  anniversaryDate: string;
  gender: 'male' | 'female' | 'other';
  vipFlag: boolean;
  isBlacklisted: boolean;
  preferences: string;
  loyaltyPoints: number;
}

export type OrderType = 'dine_in' | 'self_service' | 'delivery' | 'online';
export type OrderStatus = 'running' | 'pending_tender' | 'complete' | 'cancelled' | 'complimentary';
export type PaymentMethod =
  | 'cash'
  | 'card'
  | 'wallet'
  | 'razorpay'
  | 'upi'
  | 'cod'
  | 'online'
  | 'bank_transfer';

export interface OrderItem {
  id: string;
  menuItemId?: string;
  itemName: string;
  variationName?: string;
  addons: { name: string; price: number }[];
  isOpenItem?: boolean;
  qty: number;
  unitPrice: number;
  taxRatePct: number;
  taxType: TaxType;
  comment: string;
  isNc?: boolean;
  kotId?: string;
  status: 'draft' | 'kot' | 'cancelled';
}

export interface PaymentEntry {
  id: string;
  method: PaymentMethod;
  amount: number;
  txnNumber?: string;
  paidAt: string;
}

export type BillEvent = {
  at: string;
  staffId: string;
  staffName: string;
  total: number;
  cgst: number;
  sgst: number;
} & (
  | { kind: 'issued' | 'settled' | 'complimentary' }
  | { kind: 'payment'; paymentId: string; amount: number; from: PaymentMethod; to: PaymentMethod }
  | { kind: 'void'; previousStatus: OrderStatus; reason: string }
);

export interface Order {
  id: string;
  billNo?: string;
  orderType: OrderType;
  tableId?: string;
  tableLabel?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  waiterName?: string;
  deliveryBoyName?: string;
  pax: number;
  billComment: string;
  status: OrderStatus;
  items: OrderItem[];
  discountType: 'pct' | 'fixed';
  discountValue: number;
  discountCode?: string;
  discountAmount: number;
  serviceChargePct: number;
  serviceChargeAmount: number;
  deliveryCharge: number;
  containerCharge: number;
  waiterTip: number;
  taxRemoved: boolean;
  loyaltyRedeemedPts: number;
  loyaltyRedeemedAmount: number;
  earnedPoints: number;
  subTotal: number;
  taxAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  roundOff: number;
  total: number;
  paidAmount: number;
  creditDue: number;
  cashReturn: number;
  payments: PaymentEntry[];
  billHistory?: BillEvent[];
  qrOrderIds?: string[];
  ebillSent: boolean;
  cancelReason?: string;
  createdAt: string;
  settledAt?: string;
  createdBy: string;
}

export type KotStatus = 'running' | 'preparing' | 'ready' | 'pending_for_bill' | 'complete' | 'cancelled';

export interface KotTicket {
  id: string;
  kotNo: string;
  orderId: string;
  orderType: OrderType;
  tableLabel: string;
  customerName?: string;
  customerPhone?: string;
  isNcKot: boolean;
  status: KotStatus;
  items: { itemName: string; variationName?: string; addons: string[]; qty: number; comment: string }[];
  cancelReason?: string;
  createdAt: string;
  createdBy: string;
}

export interface AdvanceOrder {
  id: string;
  orderNo: string;
  orderType: 'dine_in' | 'take_away' | 'delivery' | 'catering';
  orderDate: string;
  deliveryDate: string;
  deliveryTime: string;
  customerName: string;
  phone: string;
  username: string;
  status: 'scheduled' | 'preparing' | 'completed' | 'cancelled';
  advancePaid: number;
  netAmount: number;
  notes: string;
}

export interface AggregatorChannel {
  id: string;
  name: string;
  isOnline: boolean;
  lastToggledAt: string;
}

export type ReservationStatus = 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show';

export interface TableReservation {
  id: string;
  bookingReference: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  partySize: number;
  reservationDate: string;
  timeSlot: string;
  durationMins: number;
  areaId: string;
  tableId?: string;
  status: ReservationStatus;
  specialRequests: string;
  source: 'walk_in' | 'phone' | 'website';
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  unit: 'kg' | 'L' | 'pcs';
  currentStock: number;
  minStockAlert: number;
  costPerUnit: number;
  supplierName: string;
  updatedAt: string;
}

export interface DayClose {
  id: string;
  businessDate: string;
  closedAt: string;
  closedBy: string;
  totalOrders: number;
  dineInSales: number;
  takeawaySales: number;
  deliverySales: number;
  cashCollected: number;
  cardCollected: number;
  upiCollected: number;
  discountsGiven: number;
  taxesCollected: number;
  pettyCashExpenses: number;
  safeDrops: number;
  expectedCash: number;
  actualCash: number;
  variance: number;
  status: 'CLOSED';
}

export interface Announcement {
  id: string;
  message: string;
  createdBy: string;
  createdAt: string;
}

export interface PendingQrOrderItem {
  itemId: string;
  name: string;
  qty: number;
  price: number;
  notes?: string;
}

export interface PendingQrOrder {
  id: string;
  restaurantId: string;
  tableNumber: string;
  source: 'table_qr';
  status: 'pending_approval' | 'accepted' | 'preparing' | 'served' | 'completed' | 'cancelled';
  customerName?: string;
  customerPhone?: string;
  items: PendingQrOrderItem[];
  totalAmount: number;
  createdAt?: unknown;
}

export type AppRoute =
  | 'dashboard'
  | 'pos-tables'
  | 'pos-billing'
  | 'pos-live-ops'
  | 'pos-menu'
  | 'pos-reports'
  | 'pos-tables-setup'
  | 'system-catalog'
  | 'settings'
  | 'design';


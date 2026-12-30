import type {
  AnalyticsEvent,
  Business,
  Coupon,
  Menu,
  Order,
  OrderItem,
  OrderStatus,
  OrderWithItems,
  PaymentMethod,
  PaymentRequest,
  PaymentStatus,
  PaymentTransaction,
  Product,
  Section,
  ShippingZone,
  StaffMember,
  TipSettings,
} from './types';

export type NewBusiness = Partial<Business> & { owner_id: string; name: string; slug: string };
export type NewMenu = { business_id: string; name: string; position?: number; is_active?: boolean };
export type NewSection = {
  business_id: string;
  menu_id: string | null;
  name: string;
  prep_time?: string | null;
  position?: number;
};
export type NewProduct = Omit<Product, 'id' | 'created_at' | 'updated_at'> & { id?: string };
export type NewOrder = Omit<Order, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string };
export type NewOrderItem = Omit<OrderItem, 'id' | 'order_id'>;
export type NewCoupon = Omit<Coupon, 'id' | 'created_at' | 'used_count'> & { id?: string; used_count?: number };
export type NewZone = Omit<ShippingZone, 'id'> & { id?: string };
export type NewPaymentRequest = Omit<PaymentRequest, 'id' | 'created_at' | 'status' | 'paid_at'> & {
  id?: string;
  status?: PaymentStatus;
  created_at?: string;
};
export type NewPaymentTransaction = Omit<PaymentTransaction, 'id' | 'created_at'> & { id?: string; created_at?: string };

export interface DataStore {
  // businesses
  getBusinessForUser(ownerId: string): Promise<Business | null>;
  getBusinessById(id: string): Promise<Business | null>;
  getBusinessBySlug(slug: string): Promise<Business | null>;
  createBusiness(input: NewBusiness): Promise<Business>;
  updateBusiness(id: string, patch: Partial<Business>): Promise<Business>;
  /** Negocios con plan de pago vigente o vencido (no free, no lifetime) para recordatorios. */
  listRemindableBusinesses(): Promise<Business[]>;

  // menus
  listMenus(businessId: string): Promise<Menu[]>;
  createMenu(input: NewMenu): Promise<Menu>;
  updateMenu(id: string, patch: Partial<Pick<Menu, 'name' | 'is_active' | 'position'>>): Promise<void>;
  deleteMenu(id: string): Promise<void>;

  // sections
  listSections(businessId: string): Promise<Section[]>;
  createSection(input: NewSection): Promise<Section>;
  updateSection(id: string, patch: Partial<Pick<Section, 'name' | 'prep_time' | 'position' | 'menu_id'>>): Promise<void>;
  deleteSection(id: string): Promise<void>;

  // products
  listProducts(businessId: string): Promise<Product[]>;
  createProduct(input: NewProduct): Promise<Product>;
  updateProduct(id: string, patch: Partial<Product>): Promise<void>;
  deleteProduct(id: string): Promise<void>;
  decrementStock(productId: string, qty: number): Promise<void>;

  // orders
  listOrders(businessId: string, opts?: { sinceIso?: string | null }): Promise<OrderWithItems[]>;
  getOrder(businessId: string, id: string): Promise<OrderWithItems | null>;
  createOrder(order: NewOrder, items: NewOrderItem[]): Promise<OrderWithItems>;
  updateOrderStatus(businessId: string, id: string, status: OrderStatus): Promise<boolean>;

  // coupons
  listCoupons(businessId: string): Promise<Coupon[]>;
  getCouponByCode(businessId: string, code: string): Promise<Coupon | null>;
  createCoupon(input: NewCoupon): Promise<Coupon>;
  updateCoupon(id: string, patch: Partial<Pick<Coupon, 'active'>>): Promise<void>;
  deleteCoupon(id: string): Promise<void>;
  incrementCouponUse(id: string): Promise<void>;

  // shipping zones
  listZones(businessId: string): Promise<ShippingZone[]>;
  createZone(input: NewZone): Promise<ShippingZone>;
  deleteZone(id: string): Promise<void>;

  // payment methods
  listPaymentMethods(businessId: string): Promise<PaymentMethod[]>;
  upsertPaymentMethod(input: {
    business_id: string;
    method_type: string;
    enabled: boolean;
    discount_percent: number;
    account_info: Record<string, unknown>;
    display_order: number;
  }): Promise<PaymentMethod>;
  deletePaymentMethod(id: string): Promise<void>;

  // tip settings
  getTipSettings(businessId: string): Promise<TipSettings | null>;
  upsertTipSettings(input: {
    business_id: string;
    enabled: boolean;
    options: number[];
    custom_allowed: boolean;
    label: string;
  }): Promise<TipSettings>;

  // staff
  listStaff(businessId: string): Promise<StaffMember[]>;
  addStaff(input: { business_id: string; email: string; role: 'manager' | 'staff' }): Promise<StaffMember>;
  deleteStaff(id: string): Promise<void>;

  // analytics
  trackEvent(businessId: string, eventName: string, payload?: Record<string, unknown>): Promise<void>;
  listEvents(businessId: string, sinceIso: string): Promise<AnalyticsEvent[]>;

  // payments
  createPaymentRequest(input: NewPaymentRequest): Promise<PaymentRequest>;
  getPaymentRequest(id: string): Promise<PaymentRequest | null>;
  updatePaymentRequest(id: string, patch: Partial<PaymentRequest>): Promise<void>;
  /** Pasa la solicitud a `paid` solo si aún no lo estaba (atómico). true si esta llamada la reclamó. */
  claimPaymentRequestPaid(
    id: string,
    patch: { paid_at: string; pay_request_hash?: string | null }
  ): Promise<boolean>;
  findPaymentRequestByHash(hash: string): Promise<PaymentRequest | null>;
  /** Solicitudes abiertas (pending o failed) de un link de pago, más recientes primero. */
  listOpenRequestsByProviderPaymentId(providerPaymentId: string, statuses?: PaymentStatus[]): Promise<PaymentRequest[]>;
  listPaymentRequests(businessId: string): Promise<PaymentRequest[]>;
  /** Solicitud asociada a un payment_id (los links dinámicos son únicos por solicitud). */
  getPaymentRequestByProviderPaymentId(providerPaymentId: string): Promise<PaymentRequest | null>;
  /** Guarda el secreto de firma de un link dinámico; nunca se expone al cliente. */
  savePaymentLinkSecret(paymentId: string, secret: string): Promise<void>;
  findPaymentLinkSecret(paymentId: string): Promise<string | null>;
  findTransactionByHash(payRequestHash: string): Promise<PaymentTransaction | null>;
  findTransactionByTxId(txid: string): Promise<PaymentTransaction | null>;
  insertPaymentTransaction(input: NewPaymentTransaction): Promise<PaymentTransaction>;
  updatePaymentTransaction(id: string, patch: Partial<PaymentTransaction>): Promise<void>;
  /** Pasa la transacción a `paid` solo si aún no lo estaba (atómico). true si esta llamada la reclamó. */
  claimPaymentTransactionPaid(
    id: string,
    patch: { paid_at: string; provider_txid?: string | null; provider_pay_request_hash?: string | null }
  ): Promise<boolean>;
}

export function makeId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

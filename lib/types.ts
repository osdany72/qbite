export type Plan = 'free' | 'normal' | 'premium';
export type Billing = 'monthly' | 'annual' | 'once';
export type OrderStatus = 'pending' | 'paid' | 'preparing' | 'ready' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface Business {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  theme: string;
  brand_color: string | null;
  custom_domain: string | null;
  timezone: string;
  primary_currency: string;
  secondary_enabled: boolean;
  secondary_currency: string;
  exchange_rate: number;
  whatsapp: string | null;
  phone: string | null;
  address: string | null;
  map_url: string | null;
  welcome_message: string | null;
  delivery_zone: string | null;
  delivery_cost: number;
  delivery_time: string | null;
  delivery_min: number;
  hours_enabled: boolean;
  open_time: string;
  close_time: string;
  plan: Plan;
  plan_billing: Billing;
  plan_expires_at: string | null;
  lifetime: boolean;
  reminder_7d_sent: boolean;
  reminder_3d_sent: boolean;
  reminder_1d_sent: boolean;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Menu {
  id: string;
  business_id: string;
  name: string;
  is_active: boolean;
  position: number;
  created_at: string;
}

export interface Section {
  id: string;
  business_id: string;
  menu_id: string | null;
  name: string;
  prep_time: string | null;
  position: number;
  created_at: string;
}

export interface Variant {
  name: string;
  price: number;
}

export interface OptionChoice {
  name: string;
  price: number;
}

export interface OptionGroup {
  name: string;
  required: boolean;
  choices: OptionChoice[];
}

export interface Extra {
  name: string;
  price: number;
}

export interface Product {
  id: string;
  business_id: string;
  menu_id: string | null;
  section_id: string | null;
  name: string;
  description: string | null;
  price: number;
  old_price: number | null;
  image_url: string | null;
  badge: string | null;
  available: boolean;
  stock: number | null;
  prep_time: string | null;
  featured: boolean;
  variants: Variant[];
  options: OptionGroup[];
  extras: Extra[];
  position: number;
  created_at: string;
  updated_at: string;
}

export type PaymentMethodType = 'cash' | 'transfermovil' | 'enzona' | 'paypal' | 'stripe' | 'mercadopago' | 'custom';

export interface PaymentMethod {
  id: string;
  business_id: string;
  method_type: PaymentMethodType;
  enabled: boolean;
  discount_percent: number;
  account_info: Record<string, unknown>;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface TipSettings {
  id: string;
  business_id: string;
  enabled: boolean;
  options: number[];
  custom_allowed: boolean;
  label: string;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  user_id: string;
  business_id: string | null;
  rating: number;
  comment: string | null;
  featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  business_id: string;
  menu_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_address: string | null;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  delivery_cost: number;
  total: number;
  currency: string;
  notes: string | null;
  scheduled_for: string | null;
  whatsapp_message: string | null;
  payment_method: PaymentMethodType | null;
  payment_discount: number;
  tip_amount: number;
  tip_percent: number;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  notes: string | null;
  options: OptionChoice[];
  extras: OptionChoice[];
  subtotal: number;
}

export interface OrderWithItems extends Order {
  items: OrderItem[];
}

export interface Coupon {
  id: string;
  business_id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
  active: boolean;
  created_at: string;
}

export interface ShippingZone {
  id: string;
  business_id: string;
  name: string;
  cost: number;
  min_order: number;
  is_active: boolean;
}

export interface StaffMember {
  id: string;
  business_id: string;
  user_id: string | null;
  email: string | null;
  role: 'manager' | 'staff';
  permissions: Record<string, unknown>;
  created_at: string;
}

export interface AnalyticsEvent {
  id: string;
  business_id: string;
  event_name: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface PaymentRequest {
  id: string;
  business_id: string;
  plan: Plan;
  billing: Billing;
  amount: number;
  currency: string;
  provider: string;
  provider_payment_id: string | null;
  pay_request_hash: string | null;
  hosted_payment_url: string | null;
  status: PaymentStatus;
  created_at: string;
  paid_at: string | null;
}

export interface PaymentTransaction {
  id: string;
  business_id: string;
  plan: Plan;
  billing: Billing;
  amount: number;
  currency: string;
  provider: string;
  provider_payment_id: string | null;
  provider_pay_request_hash: string | null;
  provider_txid: string | null;
  status: PaymentStatus;
  created_at: string;
  paid_at: string | null;
}

export interface CartLineInput {
  productId: string;
  quantity: number;
  variant?: string | null;
  options?: Array<{ group: string; choice: string }>;
  extras?: string[];
  notes?: string | null;
}

export interface CreateOrderInput {
  slug: string;
  customer: { name: string; phone: string; address?: string | null };
  items: CartLineInput[];
  couponCode?: string | null;
  fulfillment?: 'pickup' | 'delivery';
  zoneId?: string | null;
  notes?: string | null;
  scheduledFor?: string | null;
  paymentMethod?: PaymentMethodType | null;
  tipPercent?: number;
}

export interface ProductDraftInput {
  menu_id: string;
  section_id: string | null;
  name: string;
  description: string | null;
  price: number;
  old_price: number | null;
  image_url: string | null;
  badge: string | null;
  available: boolean;
  stock: number | null;
  prep_time: string | null;
  featured: boolean;
  variants: Variant[];
  options: OptionGroup[];
  extras: Extra[];
}

export interface BusinessSettingsInput {
  name?: string;
  slug?: string;
  whatsapp?: string | null;
  phone?: string | null;
  address?: string | null;
  map_url?: string | null;
  welcome_message?: string | null;
  delivery_zone?: string | null;
  delivery_cost?: number;
  delivery_min?: number;
  delivery_time?: string | null;
  primary_currency?: string;
  secondary_enabled?: boolean;
  secondary_currency?: string;
  exchange_rate?: number;
  hours_enabled?: boolean;
  open_time?: string;
  close_time?: string;
  timezone?: string;
  theme?: string;
  brand_color?: string | null;
  logo_url?: string | null;
  custom_domain?: string | null;
  published?: boolean;
}

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

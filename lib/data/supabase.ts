import 'server-only';
import { adminClient } from '../supabase/admin';
import type {
  AnalyticsEvent,
  Business,
  Coupon,
  Menu,
  Order,
  OrderItem,
  PaymentMethod,
  PaymentRequest,
  PaymentStatus,
  PaymentTransaction,
  Product,
  Section,
  ShippingZone,
  StaffMember,
  TipSettings,
} from '../types';
import type { DataStore } from '../store';

const num = (v: unknown, fallback = 0) => {
  if (v === null || v === undefined) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const numOrNull = (v: unknown) => {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export function normalizeBusiness(row: Record<string, unknown>): Business {
  return {
    ...(row as unknown as Business),
    exchange_rate: num(row.exchange_rate, 1),
    delivery_cost: num(row.delivery_cost),
    delivery_min: num(row.delivery_min),
  };
}

export function normalizeProduct(row: Record<string, unknown>): Product {
  return {
    ...(row as unknown as Product),
    price: num(row.price),
    old_price: numOrNull(row.old_price),
    stock: numOrNull(row.stock),
    variants: Array.isArray(row.variants) ? (row.variants as Product['variants']) : [],
    options: Array.isArray(row.options) ? (row.options as Product['options']) : [],
    extras: Array.isArray(row.extras) ? (row.extras as Product['extras']) : [],
  };
}

export function normalizeOrder(row: Record<string, unknown>): Order {
  return {
    ...(row as unknown as Order),
    subtotal: num(row.subtotal),
    discount: num(row.discount),
    delivery_cost: num(row.delivery_cost),
    total: num(row.total),
    payment_discount: num(row.payment_discount),
    tip_amount: num(row.tip_amount),
    tip_percent: num(row.tip_percent),
  };
}

export function normalizeOrderItem(row: Record<string, unknown>): OrderItem {
  return {
    ...(row as unknown as OrderItem),
    unit_price: num(row.unit_price),
    subtotal: num(row.subtotal),
    options: Array.isArray(row.options) ? (row.options as OrderItem['options']) : [],
    extras: Array.isArray(row.extras) ? (row.extras as OrderItem['extras']) : [],
  };
}

function normalizeCoupon(row: Record<string, unknown>): Coupon {
  return {
    ...(row as unknown as Coupon),
    value: num(row.value),
    max_uses: numOrNull(row.max_uses),
    used_count: num(row.used_count),
  };
}

function normalizeZone(row: Record<string, unknown>): ShippingZone {
  return { ...(row as unknown as ShippingZone), cost: num(row.cost), min_order: num(row.min_order) };
}

function normalizePaymentMethod(row: Record<string, unknown>): PaymentMethod {
  return {
    ...(row as unknown as PaymentMethod),
    discount_percent: num(row.discount_percent),
    account_info: (row.account_info && typeof row.account_info === 'object' ? row.account_info : {}) as Record<string, unknown>,
    display_order: num(row.display_order),
  };
}

function normalizeTipSettings(row: Record<string, unknown>): TipSettings {
  return {
    ...(row as unknown as TipSettings),
    options: Array.isArray(row.options) ? (row.options as number[]) : [0, 5, 10, 15, 20],
    custom_allowed: Boolean(row.custom_allowed ?? true),
    label: String(row.label ?? '¿Deseas dejar propina?'),
  };
}

function normalizePaymentRequest(row: Record<string, unknown>): PaymentRequest {
  return { ...(row as unknown as PaymentRequest), amount: num(row.amount) };
}

function normalizePaymentTransaction(row: Record<string, unknown>): PaymentTransaction {
  return { ...(row as unknown as PaymentTransaction), amount: num(row.amount) };
}

export const supabaseStore: DataStore = {
  async getBusinessForUser(ownerId) {
    const db = adminClient();
    const { data, error } = await db
      .from('businesses')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(`getBusinessForUser: ${error.message}`);
    return data ? normalizeBusiness(data) : null;
  },
  async getBusinessById(id) {
    const db = adminClient();
    const { data, error } = await db.from('businesses').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(`getBusinessById: ${error.message}`);
    return data ? normalizeBusiness(data) : null;
  },
  async getBusinessBySlug(slug) {
    const db = adminClient();
    const { data, error } = await db.from('businesses').select('*').eq('slug', slug.toLowerCase()).maybeSingle();
    if (error) throw new Error(`getBusinessBySlug: ${error.message}`);
    return data ? normalizeBusiness(data) : null;
  },
  async createBusiness(input) {
    const db = adminClient();
    const row: Record<string, unknown> = { ...input };
    if (row.id === undefined) delete row.id;
    const { data, error } = await db.from('businesses').insert(row).select('*').single();
    if (error) throw new Error(`createBusiness: ${error.message}`);
    return normalizeBusiness(data);
  },
  async updateBusiness(id, patch) {
    const db = adminClient();
    const { data, error } = await db.from('businesses').update(patch).eq('id', id).select('*').single();
    if (error) throw new Error(`updateBusiness: ${error.message}`);
    return normalizeBusiness(data);
  },
  async listRemindableBusinesses() {
    const db = adminClient();
    const { data, error } = await db
      .from('businesses')
      .select('*')
      .neq('plan', 'free')
      .eq('lifetime', false)
      .not('plan_expires_at', 'is', null);
    if (error) throw new Error(`listRemindableBusinesses: ${error.message}`);
    return (data ?? []).map(normalizeBusiness);
  },

  async listMenus(businessId) {
    const db = adminClient();
    const { data } = await db.from('menus').select('*').eq('business_id', businessId).order('position', { ascending: true });
    return (data ?? []) as Menu[];
  },
  async createMenu(input) {
    const db = adminClient();
    const { data, error } = await db.from('menus').insert(input).select('*').single();
    if (error) throw new Error(`createMenu: ${error.message}`);
    return data as Menu;
  },
  async updateMenu(id, patch) {
    const db = adminClient();
    if (!Object.keys(patch).length) return;
    const { error } = await db.from('menus').update(patch).eq('id', id);
    if (error) throw new Error(`updateMenu: ${error.message}`);
  },
  async deleteMenu(id) {
    const db = adminClient();
    const { error } = await db.from('menus').delete().eq('id', id);
    if (error) throw new Error(`deleteMenu: ${error.message}`);
  },

  async listSections(businessId) {
    const db = adminClient();
    const { data } = await db.from('sections').select('*').eq('business_id', businessId).order('position', { ascending: true });
    return (data ?? []) as Section[];
  },
  async createSection(input) {
    const db = adminClient();
    const { data, error } = await db.from('sections').insert(input).select('*').single();
    if (error) throw new Error(`createSection: ${error.message}`);
    return data as Section;
  },
  async updateSection(id, patch) {
    const db = adminClient();
    if (!Object.keys(patch).length) return;
    const { error } = await db.from('sections').update(patch).eq('id', id);
    if (error) throw new Error(`updateSection: ${error.message}`);
  },
  async deleteSection(id) {
    const db = adminClient();
    const { error } = await db.from('sections').delete().eq('id', id);
    if (error) throw new Error(`deleteSection: ${error.message}`);
  },

  async listProducts(businessId) {
    const db = adminClient();
    const { data } = await db.from('products').select('*').eq('business_id', businessId).order('position', { ascending: true });
    return (data ?? []).map(normalizeProduct);
  },
  async createProduct(input) {
    const db = adminClient();
    const row: Record<string, unknown> = { ...input };
    if (row.id === undefined) delete row.id;
    const { data, error } = await db.from('products').insert(row).select('*').single();
    if (error) throw new Error(`createProduct: ${error.message}`);
    return normalizeProduct(data);
  },
  async updateProduct(id, patch) {
    const db = adminClient();
    if (!Object.keys(patch).length) return;
    const { error } = await db.from('products').update(patch).eq('id', id);
    if (error) throw new Error(`updateProduct: ${error.message}`);
  },
  async deleteProduct(id) {
    const db = adminClient();
    const { error } = await db.from('products').delete().eq('id', id);
    if (error) throw new Error(`deleteProduct: ${error.message}`);
  },
  async decrementStock(productId, qty) {
    const db = adminClient();
    const { error } = await db.rpc('decrement_product_stock', { p_product_id: productId, p_qty: qty });
    if (error) console.error('[stock] decrement failed', error.message);
  },

  async listOrders(businessId, opts) {
    const db = adminClient();
    let query = db.from('orders').select('*').eq('business_id', businessId).order('created_at', { ascending: false });
    if (opts?.sinceIso) query = query.gte('created_at', opts.sinceIso);
    const { data: orders, error } = await query;
    if (error) throw new Error(`listOrders: ${error.message}`);
    const rows = (orders ?? []).map(normalizeOrder);
    if (rows.length === 0) return [];
    const ids = rows.map((o) => o.id);
    const { data: items } = await db.from('order_items').select('*').in('order_id', ids);
    const byOrder = new Map<string, OrderItem[]>();
    for (const raw of items ?? []) {
      const it = normalizeOrderItem(raw);
      const list = byOrder.get(it.order_id) ?? [];
      list.push(it);
      byOrder.set(it.order_id, list);
    }
    return rows.map((o) => ({ ...o, items: byOrder.get(o.id) ?? [] }));
  },
  async getOrder(businessId, id) {
    const db = adminClient();
    const { data, error } = await db.from('orders').select('*').eq('business_id', businessId).eq('id', id).maybeSingle();
    if (error) throw new Error(`getOrder: ${error.message}`);
    if (!data) return null;
    const order = normalizeOrder(data);
    const { data: items, error: itemsError } = await db.from('order_items').select('*').eq('order_id', id);
    if (itemsError) throw new Error(`getOrder items: ${itemsError.message}`);
    return { ...order, items: (items ?? []).map(normalizeOrderItem) };
  },
  async createOrder(order, items) {
    const db = adminClient();
    const orderRow: Record<string, unknown> = { ...order };
    if (orderRow.created_at === undefined) delete orderRow.created_at;
    const { data: created, error } = await db.from('orders').insert(orderRow).select('*').single();
    if (error) throw new Error(`createOrder: ${error.message}`);
    const orderRowOut = normalizeOrder(created);
    const itemRows = items.map((it) => ({ ...it, order_id: orderRowOut.id }));
    const { data: insertedItems, error: itemsError } = await db.from('order_items').insert(itemRows).select('*');
    if (itemsError) {
      await db.from('orders').delete().eq('id', orderRowOut.id);
      throw new Error(`createOrderItems: ${itemsError.message}`);
    }
    return { ...orderRowOut, items: (insertedItems ?? []).map(normalizeOrderItem) };
  },
  async updateOrderStatus(businessId, id, status) {
    const db = adminClient();
    const { data, error } = await db
      .from('orders')
      .update({ status })
      .eq('business_id', businessId)
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw new Error(`updateOrderStatus: ${error.message}`);
    return Boolean(data);
  },

  async listCoupons(businessId) {
    const db = adminClient();
    const { data } = await db.from('coupons').select('*').eq('business_id', businessId).order('created_at', { ascending: false });
    return (data ?? []).map(normalizeCoupon);
  },
  async getCouponByCode(businessId, code) {
    const db = adminClient();
    const { data } = await db.from('coupons').select('*').eq('business_id', businessId).eq('code', code.toUpperCase()).maybeSingle();
    return data ? normalizeCoupon(data) : null;
  },
  async createCoupon(input) {
    const db = adminClient();
    const row: Record<string, unknown> = { ...input, code: input.code.toUpperCase() };
    if (row.id === undefined) delete row.id;
    const { data, error } = await db.from('coupons').insert(row).select('*').single();
    if (error) throw new Error(`createCoupon: ${error.message}`);
    return normalizeCoupon(data);
  },
  async updateCoupon(id, patch) {
    const db = adminClient();
    if (!Object.keys(patch).length) return;
    const { error } = await db.from('coupons').update(patch).eq('id', id);
    if (error) throw new Error(`updateCoupon: ${error.message}`);
  },
  async deleteCoupon(id) {
    const db = adminClient();
    const { error } = await db.from('coupons').delete().eq('id', id);
    if (error) throw new Error(`deleteCoupon: ${error.message}`);
  },
  async incrementCouponUse(id) {
    const db = adminClient();
    const { data } = await db.from('coupons').select('used_count').eq('id', id).maybeSingle();
    if (!data) return;
    await db.from('coupons').update({ used_count: num(data.used_count) + 1 }).eq('id', id);
  },

  async listZones(businessId) {
    const db = adminClient();
    const { data } = await db.from('shipping_zones').select('*').eq('business_id', businessId);
    return (data ?? []).map(normalizeZone);
  },
  async createZone(input) {
    const db = adminClient();
    const row: Record<string, unknown> = { ...input };
    if (row.id === undefined) delete row.id;
    const { data, error } = await db.from('shipping_zones').insert(row).select('*').single();
    if (error) throw new Error(`createZone: ${error.message}`);
    return normalizeZone(data);
  },
  async deleteZone(id) {
    const db = adminClient();
    const { error } = await db.from('shipping_zones').delete().eq('id', id);
    if (error) throw new Error(`deleteZone: ${error.message}`);
  },

  // payment methods
  async listPaymentMethods(businessId) {
    const db = adminClient();
    const { data } = await db.from('payment_methods').select('*').eq('business_id', businessId).order('display_order', { ascending: true });
    return (data ?? []).map(normalizePaymentMethod);
  },
  async upsertPaymentMethod(input) {
    const db = adminClient();
    const { data, error } = await db
      .from('payment_methods')
      .upsert(input, { onConflict: 'business_id,method_type' })
      .select('*')
      .single();
    if (error) throw new Error(`upsertPaymentMethod: ${error.message}`);
    return normalizePaymentMethod(data);
  },
  async deletePaymentMethod(id) {
    const db = adminClient();
    const { error } = await db.from('payment_methods').delete().eq('id', id);
    if (error) throw new Error(`deletePaymentMethod: ${error.message}`);
  },

  // tip settings
  async getTipSettings(businessId) {
    const db = adminClient();
    const { data } = await db.from('tip_settings').select('*').eq('business_id', businessId).maybeSingle();
    return data ? normalizeTipSettings(data) : null;
  },
  async upsertTipSettings(input) {
    const db = adminClient();
    const { data, error } = await db
      .from('tip_settings')
      .upsert(input, { onConflict: 'business_id' })
      .select('*')
      .single();
    if (error) throw new Error(`upsertTipSettings: ${error.message}`);
    return normalizeTipSettings(data);
  },

  async listStaff(businessId) {
    const db = adminClient();
    const { data } = await db.from('staff_members').select('*').eq('business_id', businessId).order('created_at', { ascending: true });
    return (data ?? []) as StaffMember[];
  },
  async addStaff(input) {
    const db = adminClient();
    const { data, error } = await db.from('staff_members').insert({ ...input, email: input.email.toLowerCase() }).select('*').single();
    if (error) throw new Error(`addStaff: ${error.message}`);
    return data as StaffMember;
  },
  async deleteStaff(id) {
    const db = adminClient();
    const { error } = await db.from('staff_members').delete().eq('id', id);
    if (error) throw new Error(`deleteStaff: ${error.message}`);
  },

  async trackEvent(businessId, eventName, payload = {}) {
    const db = adminClient();
    const { error } = await db.from('analytics_events').insert({ business_id: businessId, event_name: eventName, payload });
    if (error) console.error('[analytics] track failed', error.message);
  },
  async listEvents(businessId, sinceIso) {
    const db = adminClient();
    const { data, error } = await db
      .from('analytics_events')
      .select('*')
      .eq('business_id', businessId)
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: true });
    if (error) throw new Error(`listEvents: ${error.message}`);
    return (data ?? []) as AnalyticsEvent[];
  },

  async createPaymentRequest(input) {
    const db = adminClient();
    const row: Record<string, unknown> = { ...input, status: input.status ?? 'pending' };
    if (row.id === undefined) delete row.id;
    if (row.created_at === undefined) delete row.created_at;
    const { data, error } = await db.from('payment_requests').insert(row).select('*').single();
    if (error) throw new Error(`createPaymentRequest: ${error.message}`);
    return normalizePaymentRequest(data);
  },
  async getPaymentRequest(id) {
    const db = adminClient();
    const { data } = await db.from('payment_requests').select('*').eq('id', id).maybeSingle();
    return data ? normalizePaymentRequest(data) : null;
  },
  async updatePaymentRequest(id, patch) {
    const db = adminClient();
    if (!Object.keys(patch).length) return;
    const { error } = await db.from('payment_requests').update(patch).eq('id', id);
    if (error) throw new Error(`updatePaymentRequest: ${error.message}`);
  },
  async claimPaymentRequestPaid(id, patch) {
    const db = adminClient();
    // UPDATE condicional: solo un webhook concurrente puede pasar la solicitud a 'paid'.
    const { data, error } = await db
      .from('payment_requests')
      .update({ ...patch, status: 'paid' })
      .eq('id', id)
      .neq('status', 'paid')
      .select('id')
      .maybeSingle();
    if (error) throw new Error(`claimPaymentRequestPaid: ${error.message}`);
    return Boolean(data);
  },
  async findPaymentRequestByHash(hash) {
    const db = adminClient();
    const { data } = await db.from('payment_requests').select('*').eq('pay_request_hash', hash).maybeSingle();
    return data ? normalizePaymentRequest(data) : null;
  },
  async listOpenRequestsByProviderPaymentId(providerPaymentId, statuses: PaymentStatus[] = ['pending']) {
    const db = adminClient();
    const { data } = await db
      .from('payment_requests')
      .select('*')
      .eq('provider_payment_id', providerPaymentId)
      .in('status', statuses)
      .order('created_at', { ascending: false });
    return (data ?? []).map(normalizePaymentRequest);
  },
  async listPaymentRequests(businessId) {
    const db = adminClient();
    const { data } = await db
      .from('payment_requests')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })
      .limit(100);
    return (data ?? []).map(normalizePaymentRequest);
  },
  async getPaymentRequestByProviderPaymentId(providerPaymentId) {
    const db = adminClient();
    const { data } = await db
      .from('payment_requests')
      .select('*')
      .eq('provider_payment_id', providerPaymentId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    return data ? normalizePaymentRequest(data) : null;
  },
  async savePaymentLinkSecret(paymentId, secret) {
    const db = adminClient();
    const { error } = await db.from('payment_link_secrets').upsert({ payment_id: paymentId, secret });
    if (error) throw new Error(`savePaymentLinkSecret: ${error.message}`);
  },
  async findPaymentLinkSecret(paymentId) {
    const db = adminClient();
    const { data } = await db.from('payment_link_secrets').select('secret').eq('payment_id', paymentId).maybeSingle();
    return typeof data?.secret === 'string' ? data.secret : null;
  },
  async findTransactionByHash(payRequestHash) {
    const db = adminClient();
    const { data } = await db
      .from('payment_transactions')
      .select('*')
      .eq('provider', 'allpays')
      .eq('provider_pay_request_hash', payRequestHash)
      .maybeSingle();
    return data ? normalizePaymentTransaction(data) : null;
  },
  async findTransactionByTxId(txid) {
    const db = adminClient();
    const { data } = await db.from('payment_transactions').select('*').eq('provider', 'allpays').eq('provider_txid', txid).maybeSingle();
    return data ? normalizePaymentTransaction(data) : null;
  },
  async insertPaymentTransaction(input) {
    const db = adminClient();
    const row: Record<string, unknown> = { ...input };
    if (row.id === undefined) delete row.id;
    if (row.created_at === undefined) delete row.created_at;
    const { data, error } = await db.from('payment_transactions').insert(row).select('*').single();
    if (error) throw new Error(`insertPaymentTransaction: ${error.message}`);
    return normalizePaymentTransaction(data);
  },
  async updatePaymentTransaction(id, patch) {
    const db = adminClient();
    if (!Object.keys(patch).length) return;
    const { error } = await db.from('payment_transactions').update(patch).eq('id', id);
    if (error) throw new Error(`updatePaymentTransaction: ${error.message}`);
  },
  async claimPaymentTransactionPaid(id, patch) {
    const db = adminClient();
    // UPDATE condicional: solo un reintento concurrente (failed → paid) gana la transición.
    const { data, error } = await db
      .from('payment_transactions')
      .update({ ...patch, status: 'paid' })
      .eq('id', id)
      .neq('status', 'paid')
      .select('id')
      .maybeSingle();
    if (error) throw new Error(`claimPaymentTransactionPaid: ${error.message}`);
    return Boolean(data);
  },
};

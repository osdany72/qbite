import fs from 'node:fs';
import path from 'node:path';
import type {
  AnalyticsEvent,
  Business,
  Coupon,
  Menu,
  Order,
  OrderItem,
  OrderStatus,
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
import type {
  DataStore,
  NewBusiness,
  NewCoupon,
  NewMenu,
  NewOrder,
  NewOrderItem,
  NewPaymentRequest,
  NewPaymentTransaction,
  NewProduct,
  NewSection,
  NewZone,
} from '../store';
import { makeId } from '../store';
import { buildDemoAnalytics, buildDemoData, businessDefaults } from './seed';
import { buildExtraDemos } from './extra-demos';

export const DEMO_OWNER_ID = 'demo-user';
export const DEMO_EMAIL = 'demo@qbite.local';

interface LocalDb {
  businesses: Business[];
  menus: Menu[];
  sections: Section[];
  products: Product[];
  orders: Order[];
  order_items: OrderItem[];
  coupons: Coupon[];
  shipping_zones: ShippingZone[];
  payment_methods: PaymentMethod[];
  tip_settings: TipSettings[];
  staff_members: StaffMember[];
  analytics_events: AnalyticsEvent[];
  payment_requests: PaymentRequest[];
  payment_transactions: PaymentTransaction[];
  payment_link_secrets?: Record<string, string>;
}

function dataFile() {
  return process.env.QBITE_DATA_FILE || path.join(process.cwd(), '.data', 'qbite.json');
}

function seedDb(): LocalDb {
  const primary = buildDemoData({ ownerId: DEMO_OWNER_ID, withOrders: true });
  const extras = buildExtraDemos({ ownerId: DEMO_OWNER_ID });
  const all = [
    {
      business: primary.business,
      menu: primary.menu,
      sections: primary.sections,
      products: primary.products,
      coupons: primary.coupons,
      zones: primary.zones,
      staff: primary.staff,
      orders: primary.orders,
      orderItems: primary.orderItems,
    },
    ...extras,
  ];
  const businesses = all.map((d) => d.business);
  const menus = all.map((d) => d.menu);
  const sections = all.flatMap((d) => d.sections);
  const products = all.flatMap((d) => d.products);
  const coupons = all.flatMap((d) => d.coupons);
  const zones = all.flatMap((d) => d.zones);
  const staff = all.flatMap((d) => d.staff);
  const orders = all.flatMap((d) => d.orders ?? []);
  const orderItems = all.flatMap((d) => d.orderItems ?? []);
  const analytics = all.flatMap((d) => buildDemoAnalytics(d.business.id));
  return {
    businesses,
    menus,
    sections,
    products,
    orders,
    order_items: orderItems,
    coupons,
    shipping_zones: zones,
    payment_methods: [],
    tip_settings: [],
    staff_members: staff,
    analytics_events: analytics,
    payment_requests: [],
    payment_transactions: [],
    payment_link_secrets: {},
  };
}

function readDb(): LocalDb {
  const file = dataFile();
  try {
    if (!fs.existsSync(file)) {
      const db = seedDb();
      writeDb(db);
      return db;
    }
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalDb>;
    return {
      businesses: parsed.businesses ?? [],
      menus: parsed.menus ?? [],
      sections: parsed.sections ?? [],
      products: parsed.products ?? [],
      orders: parsed.orders ?? [],
      order_items: parsed.order_items ?? [],
      coupons: parsed.coupons ?? [],
      shipping_zones: parsed.shipping_zones ?? [],
      payment_methods: parsed.payment_methods ?? [],
      tip_settings: parsed.tip_settings ?? [],
      staff_members: parsed.staff_members ?? [],
      analytics_events: parsed.analytics_events ?? [],
      payment_requests: parsed.payment_requests ?? [],
      payment_transactions: parsed.payment_transactions ?? [],
      payment_link_secrets: parsed.payment_link_secrets ?? {},
    };
  } catch {
    return seedDb();
  }
}

function writeDb(db: LocalDb) {
  const file = dataFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

/** Solo para tests: borra el archivo de datos local. */
export function resetLocalDb() {
  const file = dataFile();
  if (fs.existsSync(file)) fs.unlinkSync(file);
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const byCreatedAsc = (a: { created_at: string }, b: { created_at: string }) => a.created_at.localeCompare(b.created_at);

export const localStore: DataStore = {
  async getBusinessForUser(ownerId) {
    const db = readDb();
    const list = db.businesses.filter((b) => b.owner_id === ownerId).sort(byCreatedAsc);
    return list[0] ? clone(list[0]) : null;
  },
  async getBusinessById(id) {
    const db = readDb();
    const b = db.businesses.find((x) => x.id === id);
    return b ? clone(b) : null;
  },
  async getBusinessBySlug(slug) {
    const db = readDb();
    const b = db.businesses.find((x) => x.slug === slug.toLowerCase());
    return b ? clone(b) : null;
  },
  async createBusiness(input: NewBusiness) {
    const db = readDb();
    const now = new Date().toISOString();
    const defaults = businessDefaults(now);
    const business: Business = {
      ...defaults,
      ...input,
      id: input.id ?? makeId(),
      owner_id: input.owner_id,
      name: input.name,
      slug: input.slug,
      created_at: now,
      updated_at: now,
    };
    db.businesses.push(business);
    writeDb(db);
    return clone(business);
  },
  async updateBusiness(id, patch) {
    const db = readDb();
    const idx = db.businesses.findIndex((b) => b.id === id);
    if (idx === -1) throw new Error('business_not_found');
    const next = { ...db.businesses[idx], ...patch, id, updated_at: new Date().toISOString() };
    db.businesses[idx] = next;
    writeDb(db);
    return clone(next);
  },
  async listRemindableBusinesses() {
    const db = readDb();
    return clone(
      db.businesses.filter((b) => b.plan !== 'free' && !b.lifetime && Boolean(b.plan_expires_at))
    );
  },

  async listMenus(businessId) {
    const db = readDb();
    return clone(db.menus.filter((m) => m.business_id === businessId).sort((a, b) => a.position - b.position));
  },
  async createMenu(input: NewMenu) {
    const db = readDb();
    const menu: Menu = {
      id: makeId(),
      business_id: input.business_id,
      name: input.name,
      is_active: input.is_active ?? true,
      position: input.position ?? db.menus.filter((m) => m.business_id === input.business_id).length,
      created_at: new Date().toISOString(),
    };
    db.menus.push(menu);
    writeDb(db);
    return clone(menu);
  },
  async updateMenu(id, patch) {
    const db = readDb();
    const idx = db.menus.findIndex((m) => m.id === id);
    if (idx === -1) return;
    db.menus[idx] = { ...db.menus[idx], ...patch };
    writeDb(db);
  },
  async deleteMenu(id) {
    const db = readDb();
    db.menus = db.menus.filter((m) => m.id !== id);
    db.sections = db.sections.filter((s) => s.menu_id !== id);
    db.products = db.products.filter((p) => p.menu_id !== id);
    writeDb(db);
  },

  async listSections(businessId) {
    const db = readDb();
    return clone(db.sections.filter((s) => s.business_id === businessId).sort((a, b) => a.position - b.position));
  },
  async createSection(input: NewSection) {
    const db = readDb();
    const section: Section = {
      id: makeId(),
      business_id: input.business_id,
      menu_id: input.menu_id,
      name: input.name,
      prep_time: input.prep_time ?? null,
      position: input.position ?? db.sections.filter((s) => s.business_id === input.business_id).length,
      created_at: new Date().toISOString(),
    };
    db.sections.push(section);
    writeDb(db);
    return clone(section);
  },
  async updateSection(id, patch) {
    const db = readDb();
    const idx = db.sections.findIndex((s) => s.id === id);
    if (idx === -1) return;
    db.sections[idx] = { ...db.sections[idx], ...patch };
    writeDb(db);
  },
  async deleteSection(id) {
    const db = readDb();
    db.sections = db.sections.filter((s) => s.id !== id);
    db.products = db.products.map((p) => (p.section_id === id ? { ...p, section_id: null } : p));
    writeDb(db);
  },

  async listProducts(businessId) {
    const db = readDb();
    return clone(db.products.filter((p) => p.business_id === businessId).sort((a, b) => a.position - b.position));
  },
  async createProduct(input: NewProduct) {
    const db = readDb();
    const now = new Date().toISOString();
    const product: Product = {
      ...input,
      id: input.id ?? makeId(),
      position: input.position ?? db.products.filter((p) => p.business_id === input.business_id).length,
      created_at: now,
      updated_at: now,
    };
    db.products.push(product);
    writeDb(db);
    return clone(product);
  },
  async updateProduct(id, patch) {
    const db = readDb();
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) return;
    db.products[idx] = { ...db.products[idx], ...patch, id, updated_at: new Date().toISOString() };
    writeDb(db);
  },
  async deleteProduct(id) {
    const db = readDb();
    db.products = db.products.filter((p) => p.id !== id);
    writeDb(db);
  },
  async decrementStock(productId, qty) {
    const db = readDb();
    const idx = db.products.findIndex((p) => p.id === productId);
    if (idx === -1) return;
    const p = db.products[idx];
    if (p.stock !== null && p.stock !== undefined) {
      db.products[idx] = { ...p, stock: Math.max(0, p.stock - qty), updated_at: new Date().toISOString() };
      writeDb(db);
    }
  },

  async listOrders(businessId, opts) {
    const db = readDb();
    const since = opts?.sinceIso ?? null;
    const orders = db.orders
      .filter((o) => o.business_id === businessId && (!since || o.created_at >= since))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((o) => ({ ...o, items: db.order_items.filter((i) => i.order_id === o.id) }));
    return clone(orders);
  },
  async getOrder(businessId, id) {
    const db = readDb();
    const o = db.orders.find((x) => x.id === id && x.business_id === businessId);
    if (!o) return null;
    return clone({ ...o, items: db.order_items.filter((i) => i.order_id === o.id) });
  },
  async createOrder(order: NewOrder, items: NewOrderItem[]) {
    const db = readDb();
    const now = new Date().toISOString();
    const id = order.id ?? makeId();
    const row: Order = { ...order, id, created_at: order.created_at ?? now, updated_at: now };
    const itemRows: OrderItem[] = items.map((it) => ({ ...it, id: makeId(), order_id: id }));
    db.orders.push(row);
    db.order_items.push(...itemRows);
    writeDb(db);
    return clone({ ...row, items: itemRows });
  },
  async updateOrderStatus(businessId, id, status: OrderStatus) {
    const db = readDb();
    const idx = db.orders.findIndex((o) => o.id === id && o.business_id === businessId);
    if (idx === -1) return false;
    db.orders[idx] = { ...db.orders[idx], status, updated_at: new Date().toISOString() };
    writeDb(db);
    return true;
  },

  async listCoupons(businessId) {
    const db = readDb();
    return clone(db.coupons.filter((c) => c.business_id === businessId).sort((a, b) => b.created_at.localeCompare(a.created_at)));
  },
  async getCouponByCode(businessId, code) {
    const db = readDb();
    const c = db.coupons.find((x) => x.business_id === businessId && x.code.toUpperCase() === code.toUpperCase());
    return c ? clone(c) : null;
  },
  async createCoupon(input: NewCoupon) {
    const db = readDb();
    const coupon: Coupon = {
      ...input,
      code: input.code.toUpperCase(),
      id: input.id ?? makeId(),
      used_count: input.used_count ?? 0,
      created_at: new Date().toISOString(),
    };
    db.coupons.push(coupon);
    writeDb(db);
    return clone(coupon);
  },
  async updateCoupon(id, patch) {
    const db = readDb();
    const idx = db.coupons.findIndex((c) => c.id === id);
    if (idx === -1) return;
    db.coupons[idx] = { ...db.coupons[idx], ...patch };
    writeDb(db);
  },
  async deleteCoupon(id) {
    const db = readDb();
    db.coupons = db.coupons.filter((c) => c.id !== id);
    writeDb(db);
  },
  async incrementCouponUse(id) {
    const db = readDb();
    const idx = db.coupons.findIndex((c) => c.id === id);
    if (idx === -1) return;
    db.coupons[idx] = { ...db.coupons[idx], used_count: db.coupons[idx].used_count + 1 };
    writeDb(db);
  },

  async listZones(businessId) {
    const db = readDb();
    return clone(db.shipping_zones.filter((z) => z.business_id === businessId));
  },
  async createZone(input: NewZone) {
    const db = readDb();
    const zone: ShippingZone = { ...input, id: input.id ?? makeId() };
    db.shipping_zones.push(zone);
    writeDb(db);
    return clone(zone);
  },
  async deleteZone(id) {
    const db = readDb();
    db.shipping_zones = db.shipping_zones.filter((z) => z.id !== id);
    writeDb(db);
  },

  async listPaymentMethods(businessId) {
    const db = readDb();
    return clone(db.payment_methods.filter((m) => m.business_id === businessId).sort((a, b) => a.display_order - b.display_order));
  },
  async upsertPaymentMethod(input) {
    const db = readDb();
    const idx = db.payment_methods.findIndex((m) => m.business_id === input.business_id && m.method_type === input.method_type);
    const now = new Date().toISOString();
    if (idx >= 0) {
      db.payment_methods[idx] = { ...db.payment_methods[idx], ...input, method_type: input.method_type as PaymentMethod['method_type'], updated_at: now };
    } else {
      const pm: PaymentMethod = {
        id: makeId(),
        business_id: input.business_id,
        method_type: input.method_type as PaymentMethod['method_type'],
        enabled: input.enabled,
        discount_percent: input.discount_percent,
        account_info: input.account_info,
        display_order: input.display_order,
        created_at: now,
        updated_at: now,
      };
      db.payment_methods.push(pm);
    }
    writeDb(db);
    const result = db.payment_methods.find((m) => m.business_id === input.business_id && m.method_type === input.method_type)!;
    return clone(result);
  },
  async deletePaymentMethod(id) {
    const db = readDb();
    db.payment_methods = db.payment_methods.filter((m) => m.id !== id);
    writeDb(db);
  },

  async getTipSettings(businessId) {
    const db = readDb();
    const ts = db.tip_settings.find((t) => t.business_id === businessId);
    return ts ? clone(ts) : null;
  },
  async upsertTipSettings(input) {
    const db = readDb();
    const idx = db.tip_settings.findIndex((t) => t.business_id === input.business_id);
    const now = new Date().toISOString();
    if (idx >= 0) {
      db.tip_settings[idx] = { ...db.tip_settings[idx], ...input, updated_at: now };
    } else {
      const ts: TipSettings = {
        id: makeId(),
        business_id: input.business_id,
        enabled: input.enabled,
        options: input.options,
        custom_allowed: input.custom_allowed,
        label: input.label,
        created_at: now,
        updated_at: now,
      };
      db.tip_settings.push(ts);
    }
    writeDb(db);
    const result = db.tip_settings.find((t) => t.business_id === input.business_id)!;
    return clone(result);
  },

  async listStaff(businessId) {
    const db = readDb();
    return clone(db.staff_members.filter((s) => s.business_id === businessId).sort(byCreatedAsc));
  },
  async addStaff(input) {
    const db = readDb();
    const member: StaffMember = {
      id: makeId(),
      business_id: input.business_id,
      user_id: null,
      email: input.email.toLowerCase(),
      role: input.role,
      permissions: {},
      created_at: new Date().toISOString(),
    };
    db.staff_members.push(member);
    writeDb(db);
    return clone(member);
  },
  async deleteStaff(id) {
    const db = readDb();
    db.staff_members = db.staff_members.filter((s) => s.id !== id);
    writeDb(db);
  },

  async trackEvent(businessId, eventName, payload = {}) {
    const db = readDb();
    db.analytics_events.push({
      id: makeId(),
      business_id: businessId,
      event_name: eventName,
      payload,
      created_at: new Date().toISOString(),
    });
    // Evitar crecimiento infinito del archivo local.
    if (db.analytics_events.length > 5000) db.analytics_events = db.analytics_events.slice(-5000);
    writeDb(db);
  },
  async listEvents(businessId, sinceIso) {
    const db = readDb();
    return clone(db.analytics_events.filter((e) => e.business_id === businessId && e.created_at >= sinceIso));
  },

  async createPaymentRequest(input: NewPaymentRequest) {
    const db = readDb();
    const req: PaymentRequest = {
      ...input,
      id: input.id ?? makeId(),
      status: input.status ?? 'pending',
      paid_at: null,
      created_at: input.created_at ?? new Date().toISOString(),
    };
    db.payment_requests.push(req);
    writeDb(db);
    return clone(req);
  },
  async getPaymentRequest(id) {
    const db = readDb();
    const r = db.payment_requests.find((x) => x.id === id);
    return r ? clone(r) : null;
  },
  async updatePaymentRequest(id, patch) {
    const db = readDb();
    const idx = db.payment_requests.findIndex((r) => r.id === id);
    if (idx === -1) return;
    db.payment_requests[idx] = { ...db.payment_requests[idx], ...patch, id };
    writeDb(db);
  },
  async claimPaymentRequestPaid(id, patch) {
    // Lee, comprueba y escribe de forma síncrona: en un único proceso Node es atómico.
    const db = readDb();
    const idx = db.payment_requests.findIndex((r) => r.id === id);
    if (idx === -1) return false;
    if (db.payment_requests[idx].status === 'paid') return false;
    db.payment_requests[idx] = { ...db.payment_requests[idx], ...patch, status: 'paid', id };
    writeDb(db);
    return true;
  },
  async findPaymentRequestByHash(hash) {
    const db = readDb();
    const r = db.payment_requests.find((x) => x.pay_request_hash === hash);
    return r ? clone(r) : null;
  },
  async listOpenRequestsByProviderPaymentId(providerPaymentId, statuses: PaymentStatus[] = ['pending']) {
    const db = readDb();
    return clone(
      db.payment_requests
        .filter((r) => r.provider_payment_id === providerPaymentId && statuses.includes(r.status))
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
    );
  },
  async listPaymentRequests(businessId) {
    const db = readDb();
    return clone(db.payment_requests.filter((r) => r.business_id === businessId).sort((a, b) => b.created_at.localeCompare(a.created_at)));
  },
  async getPaymentRequestByProviderPaymentId(providerPaymentId) {
    const db = readDb();
    const matches = db.payment_requests
      .filter((r) => r.provider_payment_id === providerPaymentId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return matches[0] ? clone(matches[0]) : null;
  },
  async savePaymentLinkSecret(paymentId, secret) {
    const db = readDb();
    db.payment_link_secrets = { ...(db.payment_link_secrets ?? {}), [paymentId]: secret };
    writeDb(db);
  },
  async findPaymentLinkSecret(paymentId) {
    const db = readDb();
    return db.payment_link_secrets?.[paymentId] ?? null;
  },
  async findTransactionByHash(payRequestHash) {
    const db = readDb();
    const t = db.payment_transactions.find((x) => x.provider_pay_request_hash === payRequestHash);
    return t ? clone(t) : null;
  },
  async findTransactionByTxId(txid) {
    const db = readDb();
    const t = db.payment_transactions.find((x) => x.provider_txid === txid);
    return t ? clone(t) : null;
  },
  async insertPaymentTransaction(input: NewPaymentTransaction) {
    const db = readDb();
    // Mismas restricciones únicas que Postgres (ver 0001_init.sql): idempotencia del webhook.
    if (
      input.provider_pay_request_hash &&
      db.payment_transactions.some(
        (t) => t.provider === input.provider && t.provider_pay_request_hash === input.provider_pay_request_hash
      )
    ) {
      throw new Error('duplicate key value violates unique constraint "payment_transactions_hash_unique"');
    }
    if (
      input.provider_txid &&
      db.payment_transactions.some((t) => t.provider === input.provider && t.provider_txid === input.provider_txid)
    ) {
      throw new Error('duplicate key value violates unique constraint "payment_transactions_txid_unique"');
    }
    const tx: PaymentTransaction = { ...input, id: input.id ?? makeId(), created_at: input.created_at ?? new Date().toISOString() };
    db.payment_transactions.push(tx);
    writeDb(db);
    return clone(tx);
  },
  async updatePaymentTransaction(id, patch) {
    const db = readDb();
    const idx = db.payment_transactions.findIndex((t) => t.id === id);
    if (idx === -1) return;
    db.payment_transactions[idx] = { ...db.payment_transactions[idx], ...patch, id };
    writeDb(db);
  },
  async claimPaymentTransactionPaid(id, patch) {
    const db = readDb();
    const idx = db.payment_transactions.findIndex((t) => t.id === id);
    if (idx === -1) return false;
    if (db.payment_transactions[idx].status === 'paid') return false;
    if (
      patch.provider_pay_request_hash &&
      db.payment_transactions.some(
        (t) => t.id !== id && t.provider === db.payment_transactions[idx].provider && t.provider_pay_request_hash === patch.provider_pay_request_hash
      )
    ) {
      throw new Error('duplicate key value violates unique constraint "payment_transactions_hash_unique"');
    }
    if (
      patch.provider_txid &&
      db.payment_transactions.some((t) => t.id !== id && t.provider === db.payment_transactions[idx].provider && t.provider_txid === patch.provider_txid)
    ) {
      throw new Error('duplicate key value violates unique constraint "payment_transactions_txid_unique"');
    }
    db.payment_transactions[idx] = { ...db.payment_transactions[idx], ...patch, status: 'paid', id };
    writeDb(db);
    return true;
  },
};

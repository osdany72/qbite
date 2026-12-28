'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { can, effectivePlan, planLimits } from '@/lib/plans';
import { normalizePhone, slugify } from '@/lib/utils';
import type {
  ActionResult,
  Business,
  BusinessSettingsInput,
  Coupon,
  Extra,
  OptionGroup,
  Plan,
  ProductDraftInput,
  Variant,
} from '@/lib/types';
import type { DataStore } from '@/lib/store';

interface Ctx {
  userId: string;
  store: DataStore;
  business: Business;
  plan: Plan;
}

async function getCtx(): Promise<Ctx | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const store = getStore();
  const business = await store.getBusinessForUser(user.id).catch(() => null);
  if (!business) return null;
  return { userId: user.id, store, business, plan: effectivePlan(business) };
}

const NO_SESSION: ActionResult<never> = { ok: false, error: 'Tu sesión expiró. Vuelve a iniciar sesión.' };

function revalidateAll(slug?: string, oldSlug?: string) {
  revalidatePath('/dashboard', 'layout');
  if (slug) revalidatePath(`/m/${slug}`);
  if (oldSlug && oldSlug !== slug) revalidatePath(`/m/${oldSlug}`);
}

function errMessage(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  if (/duplicate|unique|23505/i.test(message)) return 'Ya existe un registro con ese valor.';
  return 'No se pudo guardar el cambio. Inténtalo de nuevo.';
}

const cleanStr = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const cleanNum = (v: unknown, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, n) : fallback;
};
const cleanTime = (v: unknown, fallback: string) => {
  const s = String(v ?? '').slice(0, 5);
  return /^\d{2}:\d{2}$/.test(s) ? s : fallback;
};
const currencies = ['USD', 'EUR', 'MXN', 'CUP', 'COP', 'ARS', 'CLP', 'PEN', 'DOP', 'VES', 'BOB', 'USD'];
const allowedCurrencies = new Set(currencies);
const allowedThemes = new Set(['clasico', 'oscuro', 'elegante', 'minimal', 'brasas']);
const allowedTimezones = new Set([
  'America/Havana',
  'America/Bogota',
  'America/Caracas',
  'America/Mexico_City',
  'America/Santo_Domingo',
  'America/New_York',
  'America/Los_Angeles',
  'America/Argentina/Buenos_Aires',
  'America/Santiago',
  'America/Lima',
  'America/Panama',
  'Europe/Madrid',
]);

// ============================================================
// NEGOCIO
// ============================================================

export async function updateBusinessSettings(input: BusinessSettingsInput): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const { store, business, plan } = ctx;

  const patch: Partial<Business> = {};
  let oldSlug: string | undefined;

  if (input.name !== undefined) {
    const name = cleanStr(input.name, 80);
    if (name.length < 2) return { ok: false, error: 'El nombre debe tener al menos 2 caracteres.' };
    patch.name = name;
  }

  if (input.slug !== undefined) {
    const slug = slugify(input.slug);
    if (slug.length < 3 || slug.length > 60) {
      return { ok: false, error: 'El link debe tener entre 3 y 60 caracteres (letras, números y guiones).' };
    }
    if (slug !== business.slug) {
      // Las palabras reservadas solo se validan al cambiar el link: el negocio demo
      // conserva su slug "demo" y debe poder guardar el resto de ajustes sin cambiarlo.
      if (['demo', 'api', 'admin', 'login', 'dashboard', 'm', 'www', 'app', 'soporte', 'legal', 'auth', 'onboarding'].includes(slug)) {
        return { ok: false, error: 'Ese link está reservado. Elige otro.' };
      }
      const taken = await store.getBusinessBySlug(slug);
      if (taken && taken.id !== business.id) return { ok: false, error: 'Ese link ya está en uso. Prueba con otro.' };
      patch.slug = slug;
      oldSlug = business.slug;
    }
  }

  if (input.whatsapp !== undefined) {
    const wa = cleanStr(input.whatsapp, 30);
    if (wa && normalizePhone(wa).length < 8) return { ok: false, error: 'El WhatsApp debe incluir código de país.' };
    patch.whatsapp = wa || null;
  }
  if (input.phone !== undefined) patch.phone = cleanStr(input.phone, 30) || null;
  if (input.address !== undefined) patch.address = cleanStr(input.address, 200) || null;
  if (input.map_url !== undefined) {
    const url = cleanStr(input.map_url, 400);
    if (url && !/^https?:\/\//i.test(url)) return { ok: false, error: 'El link del mapa debe empezar con https://' };
    patch.map_url = url || null;
  }
  if (input.welcome_message !== undefined) patch.welcome_message = cleanStr(input.welcome_message, 300) || null;
  if (input.delivery_zone !== undefined) patch.delivery_zone = cleanStr(input.delivery_zone, 200) || null;
  if (input.delivery_cost !== undefined) patch.delivery_cost = cleanNum(input.delivery_cost);
  if (input.delivery_min !== undefined) patch.delivery_min = cleanNum(input.delivery_min);
  if (input.delivery_time !== undefined) patch.delivery_time = cleanStr(input.delivery_time, 60) || null;

  if (input.primary_currency !== undefined) {
    if (!allowedCurrencies.has(input.primary_currency)) return { ok: false, error: 'Moneda no soportada.' };
    patch.primary_currency = input.primary_currency;
  }
  if (input.secondary_enabled !== undefined) patch.secondary_enabled = Boolean(input.secondary_enabled);
  if (input.secondary_currency !== undefined) {
    if (!allowedCurrencies.has(input.secondary_currency)) return { ok: false, error: 'Moneda secundaria no soportada.' };
    patch.secondary_currency = input.secondary_currency;
  }
  if (input.exchange_rate !== undefined) {
    const rate = Number(input.exchange_rate);
    if (!Number.isFinite(rate) || rate <= 0) return { ok: false, error: 'La tasa de cambio debe ser mayor que 0.' };
    patch.exchange_rate = rate;
  }

  // Horario: función desde Normal
  if (input.hours_enabled !== undefined && Boolean(input.hours_enabled) !== business.hours_enabled) {
    if (input.hours_enabled && !can('hours', plan)) {
      return { ok: false, error: 'El horario de apertura está disponible desde el plan Normal.' };
    }
    patch.hours_enabled = Boolean(input.hours_enabled) && can('hours', plan);
  }
  if (input.open_time !== undefined) patch.open_time = cleanTime(input.open_time, business.open_time);
  if (input.close_time !== undefined) patch.close_time = cleanTime(input.close_time, business.close_time);
  if (input.timezone !== undefined) patch.timezone = allowedTimezones.has(input.timezone) ? input.timezone : business.timezone;

  if (input.theme !== undefined && allowedThemes.has(input.theme)) patch.theme = input.theme;

  // Marca propia y dominio: Premium
  if (input.brand_color !== undefined) {
    const color = cleanStr(input.brand_color, 20);
    if (color && !/^#[0-9a-fA-F]{6}$/.test(color)) return { ok: false, error: 'Color de marca inválido (usa formato #RRGGBB).' };
    if (color !== (business.brand_color ?? '') && !can('brand_custom', plan)) {
      return { ok: false, error: 'El color de marca propio está disponible en el plan Premium.' };
    }
    patch.brand_color = can('brand_custom', plan) ? color || null : business.brand_color;
  }
  if (input.logo_url !== undefined) {
    const url = cleanStr(input.logo_url, 600);
    if (url && !/^(https?:\/\/|data:image\/)/i.test(url)) return { ok: false, error: 'URL de logo inválida.' };
    if (url !== (business.logo_url ?? '') && !can('brand_custom', plan)) {
      return { ok: false, error: 'El logo propio está disponible en el plan Premium.' };
    }
    patch.logo_url = can('brand_custom', plan) ? url || null : business.logo_url;
  }
  if (input.custom_domain !== undefined) {
    const domain = cleanStr(input.custom_domain, 120).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    if (domain && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) return { ok: false, error: 'Dominio inválido. Ejemplo: menu.tunegocio.com' };
    if (domain !== (business.custom_domain ?? '') && !can('custom_domain', plan)) {
      return { ok: false, error: 'El dominio personalizado está disponible en el plan Premium.' };
    }
    patch.custom_domain = can('custom_domain', plan) ? domain || null : business.custom_domain;
  }
  if (input.published !== undefined) patch.published = Boolean(input.published);

  try {
    await store.updateBusiness(business.id, patch);
  } catch (err) {
    return { ok: false, error: errMessage(err) };
  }
  revalidateAll(patch.slug ?? business.slug, oldSlug);
  return { ok: true };
}

export async function setPublishedAction(published: boolean): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  await ctx.store.updateBusiness(ctx.business.id, { published: Boolean(published) });
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

// ============================================================
// MENÚS (sucursales)
// ============================================================

export async function createMenuAction(name: string): Promise<ActionResult<{ id: string }>> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const clean = cleanStr(name, 60);
  if (clean.length < 2) return { ok: false, error: 'Escribe un nombre para el menú.' };
  const menus = await ctx.store.listMenus(ctx.business.id);
  const limits = planLimits(ctx.plan);
  if (menus.length >= limits.menus) {
    return {
      ok: false,
      error:
        limits.menus === 1
          ? `Tu plan ${ctx.plan === 'free' ? 'Free' : 'Normal'} incluye 1 menú. Pásate a Premium para tener hasta 3.`
          : 'Ya tienes el máximo de 3 menús.',
    };
  }
  const created = await ctx.store.createMenu({
    business_id: ctx.business.id,
    name: clean,
    position: menus.length,
    is_active: menus.length === 0,
  });
  revalidateAll(ctx.business.slug);
  return { ok: true, data: { id: created.id } };
}

export async function setActiveMenuAction(menuId: string): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const menus = await ctx.store.listMenus(ctx.business.id);
  if (!menus.some((m) => m.id === menuId)) return { ok: false, error: 'Menú no encontrado.' };
  for (const m of menus) {
    if (m.is_active !== (m.id === menuId)) {
      await ctx.store.updateMenu(m.id, { is_active: m.id === menuId });
    }
  }
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

export async function renameMenuAction(menuId: string, name: string): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const clean = cleanStr(name, 60);
  if (clean.length < 2) return { ok: false, error: 'Nombre demasiado corto.' };
  const menus = await ctx.store.listMenus(ctx.business.id);
  if (!menus.some((m) => m.id === menuId)) return { ok: false, error: 'Menú no encontrado.' };
  await ctx.store.updateMenu(menuId, { name: clean });
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

export async function deleteMenuAction(menuId: string): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const menus = await ctx.store.listMenus(ctx.business.id);
  if (menus.length <= 1) return { ok: false, error: 'Necesitas al menos un menú.' };
  const target = menus.find((m) => m.id === menuId);
  if (!target) return { ok: false, error: 'Menú no encontrado.' };
  await ctx.store.deleteMenu(menuId);
  if (target.is_active) {
    const rest = menus.filter((m) => m.id !== menuId);
    if (rest[0]) await ctx.store.updateMenu(rest[0].id, { is_active: true });
  }
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

// ============================================================
// SECCIONES
// ============================================================

export async function createSectionAction(input: { menuId: string; name: string; prep_time?: string | null }): Promise<ActionResult<{ id: string }>> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const name = cleanStr(input.name, 60);
  if (name.length < 2) return { ok: false, error: 'Escribe un nombre para la sección.' };
  const menus = await ctx.store.listMenus(ctx.business.id);
  if (!menus.some((m) => m.id === input.menuId)) return { ok: false, error: 'Menú no encontrado.' };
  const sections = await ctx.store.listSections(ctx.business.id);
  const menuSections = sections.filter((s) => s.menu_id === input.menuId);
  if (menuSections.length >= 30) return { ok: false, error: 'Máximo 30 secciones por menú.' };
  const created = await ctx.store.createSection({
    business_id: ctx.business.id,
    menu_id: input.menuId,
    name,
    prep_time: cleanStr(input.prep_time, 40) || null,
    position: (menuSections.at(-1)?.position ?? -1) + 1,
  });
  revalidateAll(ctx.business.slug);
  return { ok: true, data: { id: created.id } };
}

export async function updateSectionAction(
  sectionId: string,
  patch: { name?: string; prep_time?: string | null }
): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const sections = await ctx.store.listSections(ctx.business.id);
  if (!sections.some((s) => s.id === sectionId)) return { ok: false, error: 'Sección no encontrada.' };
  const clean: { name?: string; prep_time?: string | null } = {};
  if (patch.name !== undefined) {
    const name = cleanStr(patch.name, 60);
    if (name.length < 2) return { ok: false, error: 'Nombre demasiado corto.' };
    clean.name = name;
  }
  if (patch.prep_time !== undefined) clean.prep_time = cleanStr(patch.prep_time, 40) || null;
  await ctx.store.updateSection(sectionId, clean);
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

export async function deleteSectionAction(sectionId: string): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const sections = await ctx.store.listSections(ctx.business.id);
  if (!sections.some((s) => s.id === sectionId)) return { ok: false, error: 'Sección no encontrada.' };
  await ctx.store.deleteSection(sectionId);
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

export async function moveSectionAction(sectionId: string, direction: 'up' | 'down'): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const sections = await ctx.store.listSections(ctx.business.id);
  const target = sections.find((s) => s.id === sectionId);
  if (!target) return { ok: false, error: 'Sección no encontrada.' };
  const siblings = sections.filter((s) => s.menu_id === target.menu_id).sort((a, b) => a.position - b.position);
  const idx = siblings.findIndex((s) => s.id === sectionId);
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= siblings.length) return { ok: true };
  const a = siblings[idx];
  const b = siblings[swapIdx];
  await ctx.store.updateSection(a.id, { position: b.position });
  await ctx.store.updateSection(b.id, { position: a.position });
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

// ============================================================
// PRODUCTOS
// ============================================================

function sanitizeVariants(list: unknown): Variant[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((v) => ({ name: cleanStr((v as Variant)?.name, 40), price: cleanNum((v as Variant)?.price) }))
    .filter((v) => v.name.length > 0)
    .slice(0, 12);
}

function sanitizeOptions(list: unknown): OptionGroup[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((g) => {
      const raw = g as OptionGroup;
      const choices = Array.isArray(raw?.choices)
        ? raw.choices
            .map((c) => ({ name: cleanStr(c?.name, 40), price: cleanNum(c?.price) }))
            .filter((c) => c.name.length > 0)
            .slice(0, 15)
        : [];
      return { name: cleanStr(raw?.name, 40), required: Boolean(raw?.required), choices };
    })
    .filter((g) => g.name.length > 0 && g.choices.length > 0)
    .slice(0, 8);
}

function sanitizeExtras(list: unknown): Extra[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((e) => ({ name: cleanStr((e as Extra)?.name, 40), price: cleanNum((e as Extra)?.price) }))
    .filter((e) => e.name.length > 0)
    .slice(0, 20);
}

function sanitizeProductDraft(input: ProductDraftInput): { ok: true; value: Omit<ProductDraftInput, 'menu_id'> } | { ok: false; error: string } {
  const name = cleanStr(input.name, 80);
  if (name.length < 2) return { ok: false, error: 'Escribe un nombre para el producto.' };
  const price = Number(input.price);
  if (!Number.isFinite(price) || price < 0) return { ok: false, error: 'El precio debe ser un número mayor o igual a 0.' };
  const oldPriceRaw = input.old_price === null || input.old_price === undefined || (input.old_price as unknown) === '' ? null : Number(input.old_price);
  if (oldPriceRaw !== null && (!Number.isFinite(oldPriceRaw) || oldPriceRaw < 0)) {
    return { ok: false, error: 'El precio anterior debe ser un número mayor o igual a 0.' };
  }
  const stockRaw = input.stock === null || input.stock === undefined || (input.stock as unknown) === '' ? null : Math.floor(Number(input.stock));
  if (stockRaw !== null && (!Number.isFinite(stockRaw) || stockRaw < 0)) {
    return { ok: false, error: 'El stock debe ser un número entero mayor o igual a 0.' };
  }
  const image = cleanStr(input.image_url, 700) || null;
  if (image && !/^(https?:\/\/|\/|data:image\/)/i.test(image)) return { ok: false, error: 'URL de imagen inválida.' };

  return {
    ok: true,
    value: {
      section_id: input.section_id || null,
      name,
      description: cleanStr(input.description, 400) || null,
      price: Math.round(price * 100) / 100,
      old_price: oldPriceRaw === null ? null : Math.round(oldPriceRaw * 100) / 100,
      image_url: image,
      badge: cleanStr(input.badge, 24) || null,
      available: Boolean(input.available),
      stock: stockRaw,
      prep_time: cleanStr(input.prep_time, 40) || null,
      featured: Boolean(input.featured),
      variants: sanitizeVariants(input.variants),
      options: sanitizeOptions(input.options),
      extras: sanitizeExtras(input.extras),
    },
  };
}

export async function createProductAction(input: ProductDraftInput): Promise<ActionResult<{ id: string }>> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const menus = await ctx.store.listMenus(ctx.business.id);
  if (!menus.some((m) => m.id === input.menu_id)) return { ok: false, error: 'Menú no encontrado.' };
  const products = await ctx.store.listProducts(ctx.business.id);
  const limits = planLimits(ctx.plan);
  if (products.length >= limits.products) {
    return {
      ok: false,
      error: `Tu plan permite hasta ${limits.products} productos. Pasa a un plan superior para agregar más.`,
    };
  }
  if (input.section_id) {
    const sections = await ctx.store.listSections(ctx.business.id);
    if (!sections.some((s) => s.id === input.section_id && s.menu_id === input.menu_id)) {
      return { ok: false, error: 'Sección no encontrada.' };
    }
  }
  const sanitized = sanitizeProductDraft(input);
  if (!sanitized.ok) return sanitized;

  try {
    const created = await ctx.store.createProduct({
      business_id: ctx.business.id,
      menu_id: input.menu_id,
      ...sanitized.value,
      position: products.length,
    });
    revalidateAll(ctx.business.slug);
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return { ok: false, error: errMessage(err) };
  }
}

export async function updateProductAction(productId: string, input: ProductDraftInput): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const existing = (await ctx.store.listProducts(ctx.business.id)).find((p) => p.id === productId);
  if (!existing) return { ok: false, error: 'Producto no encontrado.' };
  const menus = await ctx.store.listMenus(ctx.business.id);
  if (!menus.some((m) => m.id === input.menu_id)) return { ok: false, error: 'Menú no encontrado.' };
  const sections = await ctx.store.listSections(ctx.business.id);
  if (input.section_id && !sections.some((s) => s.id === input.section_id && s.menu_id === input.menu_id)) {
    return { ok: false, error: 'La sección debe pertenecer al mismo menú.' };
  }
  const sanitized = sanitizeProductDraft(input);
  if (!sanitized.ok) return sanitized;

  try {
    await ctx.store.updateProduct(productId, { ...sanitized.value, menu_id: input.menu_id });
    revalidateAll(ctx.business.slug);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: errMessage(err) };
  }
}

export async function deleteProductAction(productId: string): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const existing = (await ctx.store.listProducts(ctx.business.id)).find((p) => p.id === productId);
  if (!existing) return { ok: false, error: 'Producto no encontrado.' };
  await ctx.store.deleteProduct(productId);
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

export async function duplicateProductAction(productId: string): Promise<ActionResult<{ id: string }>> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const products = await ctx.store.listProducts(ctx.business.id);
  const existing = products.find((p) => p.id === productId);
  if (!existing) return { ok: false, error: 'Producto no encontrado.' };
  const limits = planLimits(ctx.plan);
  if (products.length >= limits.products) {
    return { ok: false, error: `Tu plan permite hasta ${limits.products} productos. Pasa a un plan superior para agregar más.` };
  }
  const created = await ctx.store.createProduct({
    business_id: ctx.business.id,
    menu_id: existing.menu_id,
    section_id: existing.section_id,
    name: `${existing.name} (copia)`.slice(0, 80),
    description: existing.description,
    price: existing.price,
    old_price: existing.old_price,
    image_url: existing.image_url,
    badge: existing.badge,
    available: existing.available,
    stock: existing.stock,
    prep_time: existing.prep_time,
    featured: false,
    variants: existing.variants,
    options: existing.options,
    extras: existing.extras,
    position: products.length,
  });
  revalidateAll(ctx.business.slug);
  return { ok: true, data: { id: created.id } };
}

export async function moveProductAction(productId: string, direction: 'up' | 'down'): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const products = (await ctx.store.listProducts(ctx.business.id)).sort((a, b) => a.position - b.position);
  const target = products.find((p) => p.id === productId);
  if (!target) return { ok: false, error: 'Producto no encontrado.' };
  const siblings = products.filter((p) => p.section_id === target.section_id && p.menu_id === target.menu_id);
  const idx = siblings.findIndex((p) => p.id === productId);
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= siblings.length) return { ok: true };
  const a = siblings[idx];
  const b = siblings[swapIdx];
  await ctx.store.updateProduct(a.id, { position: b.position });
  await ctx.store.updateProduct(b.id, { position: a.position });
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

export async function setProductAvailableAction(productId: string, available: boolean): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const existing = (await ctx.store.listProducts(ctx.business.id)).find((p) => p.id === productId);
  if (!existing) return { ok: false, error: 'Producto no encontrado.' };
  await ctx.store.updateProduct(productId, { available: Boolean(available) });
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

// ============================================================
// CUPONES (Normal: 1 / Premium: ilimitados)
// ============================================================

export async function createCouponAction(input: {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  max_uses: number | null;
  expires_at: string | null;
}): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  if (!can('coupons', ctx.plan)) {
    return { ok: false, error: 'Los cupones están disponibles desde el plan Normal.' };
  }
  const code = cleanStr(input.code, 20).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (code.length < 3 || code.length > 20) return { ok: false, error: 'El código debe tener entre 3 y 20 letras o números.' };
  const type = input.type === 'fixed' ? 'fixed' : 'percentage';
  const value = Number(input.value);
  if (!Number.isFinite(value) || value <= 0) return { ok: false, error: 'El valor del cupón debe ser mayor que 0.' };
  if (type === 'percentage' && value > 100) return { ok: false, error: 'Un porcentaje no puede superar 100%.' };

  const existing = await ctx.store.listCoupons(ctx.business.id);
  if (ctx.plan === 'normal' && existing.length >= 1) {
    return { ok: false, error: 'El plan Normal incluye 1 cupón. Pásate a Premium para cupones ilimitados.' };
  }
  if (existing.some((c) => c.code.toUpperCase() === code)) return { ok: false, error: 'Ya existe un cupón con ese código.' };

  const maxUses = input.max_uses === null || input.max_uses === undefined ? null : Math.floor(Number(input.max_uses));
  if (maxUses !== null && (!Number.isFinite(maxUses) || maxUses < 1)) return { ok: false, error: 'El límite de usos debe ser 1 o más (o vacío para ilimitado).' };
  let expiresAt: string | null = null;
  if (input.expires_at) {
    const d = new Date(input.expires_at);
    if (Number.isNaN(d.getTime())) return { ok: false, error: 'Fecha de vencimiento inválida.' };
    expiresAt = d.toISOString();
  }

  const coupon: Omit<Coupon, 'id' | 'created_at' | 'used_count'> = {
    business_id: ctx.business.id,
    code,
    type,
    value: type === 'percentage' ? Math.round(value * 100) / 100 : Math.round(value * 100) / 100,
    max_uses: maxUses,
    expires_at: expiresAt,
    active: true,
  };
  try {
    await ctx.store.createCoupon(coupon);
  } catch (err) {
    return { ok: false, error: errMessage(err) };
  }
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

export async function toggleCouponAction(couponId: string, active: boolean): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const existing = (await ctx.store.listCoupons(ctx.business.id)).find((c) => c.id === couponId);
  if (!existing) return { ok: false, error: 'Cupón no encontrado.' };
  await ctx.store.updateCoupon(couponId, { active: Boolean(active) });
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

export async function deleteCouponAction(couponId: string): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const existing = (await ctx.store.listCoupons(ctx.business.id)).find((c) => c.id === couponId);
  if (!existing) return { ok: false, error: 'Cupón no encontrado.' };
  await ctx.store.deleteCoupon(couponId);
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

// ============================================================
// ZONAS DE ENVÍO (Premium)
// ============================================================

export async function createZoneAction(input: { name: string; cost: number; min_order: number }): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  if (!can('shipping_zones', ctx.plan)) {
    return { ok: false, error: 'Las zonas de envío están disponibles en el plan Premium.' };
  }
  const name = cleanStr(input.name, 60);
  if (name.length < 2) return { ok: false, error: 'Escribe un nombre para la zona.' };
  const cost = cleanNum(input.cost);
  const minOrder = cleanNum(input.min_order);
  const zones = await ctx.store.listZones(ctx.business.id);
  if (zones.length >= 30) return { ok: false, error: 'Máximo 30 zonas de envío.' };
  if (zones.some((z) => z.name.toLowerCase() === name.toLowerCase())) return { ok: false, error: 'Ya existe una zona con ese nombre.' };
  await ctx.store.createZone({ business_id: ctx.business.id, name, cost, min_order: minOrder, is_active: true });
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

export async function deleteZoneAction(zoneId: string): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const zones = await ctx.store.listZones(ctx.business.id);
  if (!zones.some((z) => z.id === zoneId)) return { ok: false, error: 'Zona no encontrada.' };
  await ctx.store.deleteZone(zoneId);
  revalidateAll(ctx.business.slug);
  return { ok: true };
}

// ============================================================
// EQUIPO (Premium, hasta 3 cuentas)
// ============================================================

export async function addStaffAction(input: { email: string; role: 'manager' | 'staff' }): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  if (!can('staff', ctx.plan)) {
    return { ok: false, error: 'Las cuentas de equipo están disponibles en el plan Premium.' };
  }
  const email = cleanStr(input.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Escribe un correo válido.' };
  const staff = await ctx.store.listStaff(ctx.business.id);
  if (staff.length >= 3) return { ok: false, error: 'El plan Premium incluye hasta 3 cuentas de equipo.' };
  if (staff.some((s) => (s.email ?? '').toLowerCase() === email)) return { ok: false, error: 'Ese correo ya está en tu equipo.' };
  const role = input.role === 'manager' ? 'manager' : 'staff';
  await ctx.store.addStaff({ business_id: ctx.business.id, email, role });
  revalidatePath('/dashboard', 'layout');
  return { ok: true };
}

export async function removeStaffAction(staffId: string): Promise<ActionResult> {
  const ctx = await getCtx();
  if (!ctx) return NO_SESSION;
  const staff = await ctx.store.listStaff(ctx.business.id);
  if (!staff.some((s) => s.id === staffId)) return { ok: false, error: 'Miembro no encontrado.' };
  await ctx.store.deleteStaff(staffId);
  revalidatePath('/dashboard', 'layout');
  return { ok: true };
}

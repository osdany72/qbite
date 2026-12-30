'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Star,
  TicketPercent,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { CreateOrderInput, OptionChoice, PaymentMethod, Product, Section, ShippingZone, TipSettings } from '@/lib/types';
import { cn, money } from '@/lib/utils';

// ============================================================
// Tipos públicos (solo datos que pueden verse sin sesión)
// ============================================================

export interface PublicMenuBusiness {
  name: string;
  slug: string;
  logoUrl: string | null;
  theme: string;
  brandColor: string | null;
  whatsapp: string | null;
  phone: string | null;
  address: string | null;
  mapUrl: string | null;
  welcomeMessage: string | null;
  deliveryZone: string | null;
  deliveryCost: number;
  deliveryMin: number;
  deliveryTime: string | null;
  primaryCurrency: string;
  secondaryEnabled: boolean;
  secondaryCurrency: string;
  exchangeRate: number;
  hoursActive: boolean;
  openTime: string;
  closeTime: string;
  isOpen: boolean;
}

export interface PublicMenuFeatures {
  /** Marca de agua de Qbite (plan Free). */
  watermark: boolean;
  scheduled: boolean;
  shippingZones: boolean;
  coupons: boolean;
}

export interface PublicCoupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
}



export interface PublicMenuProps {
  business: PublicMenuBusiness;
  heroImage: string | null;
  sections: Section[];
  products: Product[];
  zones: ShippingZone[];
  features: PublicMenuFeatures;
  /** Cupones activos y vigentes que se muestran como tira de promociones. */
  coupons?: PublicCoupon[];
  /** Métodos de pago habilitados por el negocio. */
  paymentMethods?: PaymentMethod[];
  /** Configuración de propina del negocio. */
  tipSettings?: TipSettings | null;
  /** Si es un menú demo, los pagos no funcionan de verdad. */
  isDemo?: boolean;
}

interface CartOption {
  group: string;
  choice: string;
  label: string;
  price: number;
}

interface CartLine {
  key: string;
  productId: string;
  name: string;
  image: string | null;
  unitPrice: number;
  variant: string | null;
  options: CartOption[];
  extras: OptionChoice[];
  notes: string | null;
  quantity: number;
}

interface CouponState {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
}

interface SuccessState {
  orderId: string;
  shortId: string;
  whatsappUrl: string | null;
  total: number;
  currency: string;
}

// ============================================================
// Utilidades
// ============================================================

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const shortOrderId = (id: string) => id.replace(/-/g, '').slice(0, 6).toUpperCase();
const isSimpleProduct = (p: Product) =>
  p.variants.length === 0 && p.options.length === 0 && p.extras.length === 0;
const isSoldOut = (p: Product) => p.stock !== null && p.stock !== undefined && p.stock <= 0;
const maxQtyFor = (p: Product) => Math.min(50, p.stock !== null && p.stock !== undefined ? Math.max(0, p.stock) : 50);

function toLocalInputValue(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function lineKey(line: Omit<CartLine, 'key'>) {
  return [
    line.productId,
    line.variant ?? '',
    line.options.map((o) => `${o.group}=${o.choice}`).join('>'),
    line.extras.map((e) => e.name).join('>'),
    (line.notes ?? '').trim(),
  ].join('::');
}

// ============================================================
// Componente
// ============================================================

export function PublicMenu({ business, heroImage, sections, products, zones, features, coupons = [], paymentMethods = [], tipSettings = null, isDemo = false }: PublicMenuProps) {
  const cur = business.primaryCurrency;
  const activeZones = React.useMemo(
    () => (features.shippingZones ? zones.filter((z) => z.is_active) : []),
    [features.shippingZones, zones]
  );
  const deliveryAvailable = Boolean(
    business.deliveryZone || business.deliveryCost > 0 || business.deliveryMin > 0 || activeZones.length > 0
  );

  const visibleSections = React.useMemo(
    () =>
      [...sections]
        .sort((a, b) => a.position - b.position)
        .filter((s) => products.some((p) => p.section_id === s.id)),
    [sections, products]
  );
  const unassigned = React.useMemo(
    () =>
      products
        .filter((p) => !p.section_id || !sections.some((s) => s.id === p.section_id))
        .sort((a, b) => a.position - b.position),
    [products, sections]
  );
  const featured = React.useMemo(
    () => products.filter((p) => p.featured).sort((a, b) => a.position - b.position),
    [products]
  );

  // ---------- Estado del carrito ----------
  const [cart, setCart] = React.useState<CartLine[]>([]);
  const [hydrated, setHydrated] = React.useState(false);
  const [activeSection, setActiveSection] = React.useState<string>('');
  const [activeProduct, setActiveProduct] = React.useState<Product | null>(null);
  const [cartOpen, setCartOpen] = React.useState(false);
  const [success, setSuccess] = React.useState<SuccessState | null>(null);

  const storageKey = `qbite_cart_${business.slug}`;

  // Analítica de visita (una vez por apertura de página). Se genera un visitorId
  // anónimo en localStorage para contar visitantes únicos (no datos personales).
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let vid = '';
        try {
          vid = localStorage.getItem('qbite_vid') || '';
          if (!vid) {
            vid = (crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)) + Date.now().toString(36);
            localStorage.setItem('qbite_vid', vid);
          }
        } catch {
          // storage bloqueado: sin visitorId
        }
        await fetch('/api/analytics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug: business.slug, event: 'menu_view', visitorId: vid || undefined }),
        });
      } catch {
        if (!cancelled) {
          // no bloquear la carga
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [business.slug]);

  // Cargar carrito persistido
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          const validIds = new Set(products.map((p) => p.id));
          const cleaned = (parsed as CartLine[]).filter(
            (l) => l && typeof l.productId === 'string' && validIds.has(l.productId) && Number(l.quantity) > 0
          );
          setCart(cleaned);
        }
      }
    } catch {
      // carrito corrupto: ignorar
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      if (cart.length === 0) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(cart));
    } catch {
      // almacenamiento no disponible
    }
  }, [cart, hydrated, storageKey]);

  // Bloqueo de scroll y Escape cuando hay overlays
  const overlayOpen = Boolean(activeProduct) || cartOpen || Boolean(success);
  React.useEffect(() => {
    if (!overlayOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (activeProduct) setActiveProduct(null);
      else if (cartOpen) setCartOpen(false);
      else if (success) setSuccess(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [overlayOpen, activeProduct, cartOpen, success]);

  // ---------- Totales ----------
  const cartCount = cart.reduce((s, l) => s + l.quantity, 0);
  const subtotal = round2(cart.reduce((s, l) => s + l.unitPrice * l.quantity, 0));

  const secondary = (value: number) => {
    if (!business.secondaryEnabled || !(business.exchangeRate > 0)) return null;
    try {
      return `≈ ${money(value * business.exchangeRate, business.secondaryCurrency)} ${business.secondaryCurrency}`;
    } catch {
      return null;
    }
  };

  const productFrom = (p: Product) => (p.variants.length ? Math.min(...p.variants.map((v) => v.price)) : p.price);

  // ---------- Carrito: acciones ----------
  const addLine = React.useCallback(
    (incoming: Omit<CartLine, 'key'>, options?: { silent?: boolean }) => {
      if (!business.isOpen) {
        toast.error('El negocio está cerrado en este momento.');
        return;
      }
      const product = products.find((p) => p.id === incoming.productId);
      if (!product || isSoldOut(product)) {
        toast.error('Este producto está agotado.');
        return;
      }
      const cap = maxQtyFor(product);
      const key = lineKey(incoming);
      let reachedCap = false;
      setCart((prev) => {
        const existing = prev.find((l) => l.key === key);
        if (existing) {
          const nextQty = Math.min(cap, existing.quantity + incoming.quantity);
          if (nextQty === existing.quantity) {
            reachedCap = true;
            return prev;
          }
          return prev.map((l) => (l.key === key ? { ...l, quantity: nextQty } : l));
        }
        const nextQty = Math.min(cap, Math.max(1, incoming.quantity));
        if (nextQty < incoming.quantity) reachedCap = true;
        return [...prev, { ...incoming, quantity: nextQty, key }];
      });
      if (reachedCap) toast.error(`Solo quedan ${cap} unidades de ${product.name}.`);
      else if (!options?.silent) toast.success(`${product.name} agregado a tu pedido`);
    },
    [business.isOpen, products]
  );

  const addSimpleProduct = React.useCallback(
    (p: Product) => {
      addLine({
        productId: p.id,
        name: p.name,
        image: p.image_url,
        unitPrice: Number(p.price),
        variant: null,
        options: [],
        extras: [],
        notes: null,
        quantity: 1,
      });
    },
    [addLine]
  );

  const changeQty = (key: string, delta: number) => {
    setCart((prev) => {
      const line = prev.find((l) => l.key === key);
      if (!line) return prev;
      const product = products.find((p) => p.id === line.productId);
      const cap = product ? maxQtyFor(product) : 50;
      const nextQty = Math.min(cap, line.quantity + delta);
      if (nextQty <= 0) return prev.filter((l) => l.key !== key);
      return prev.map((l) => (l.key === key ? { ...l, quantity: nextQty } : l));
    });
  };

  const removeLine = (key: string) => setCart((prev) => prev.filter((l) => l.key !== key));

  // ---------- Modal de producto ----------
  const [variantName, setVariantName] = React.useState<string | null>(null);
  const [optionSel, setOptionSel] = React.useState<Record<string, string>>({});
  const [extrasSel, setExtrasSel] = React.useState<string[]>([]);
  const [lineNotes, setLineNotes] = React.useState('');
  const [lineQty, setLineQty] = React.useState(1);
  const [modalError, setModalError] = React.useState<string | null>(null);

  function openProduct(p: Product) {
    setActiveProduct(p);
    setVariantName(p.variants[0]?.name ?? null);
    const init: Record<string, string> = {};
    for (const g of p.options) {
      if (g.choices.length === 1) init[g.name] = g.choices[0].name;
    }
    setOptionSel(init);
    setExtrasSel([]);
    setLineNotes('');
    setLineQty(1);
    setModalError(null);
  }

  const missingGroup = activeProduct?.options.find((g) => g.required && !optionSel[g.name]) ?? null;
  const modalQtyCap = activeProduct ? maxQtyFor(activeProduct) : 1;

  const modalUnitPrice = React.useMemo(() => {
    if (!activeProduct) return 0;
    let base = Number(activeProduct.price);
    if (activeProduct.variants.length > 0) {
      const v = activeProduct.variants.find((x) => x.name === variantName);
      if (v) base = Number(v.price);
    }
    let total = base;
    for (const g of activeProduct.options) {
      const choice = optionSel[g.name];
      if (!choice) continue;
      const c = g.choices.find((x) => x.name === choice);
      if (c) total += Number(c.price) || 0;
    }
    for (const e of activeProduct.extras) {
      if (extrasSel.includes(e.name)) total += Number(e.price) || 0;
    }
    return round2(total);
  }, [activeProduct, variantName, optionSel, extrasSel]);

  function toggleExtra(name: string) {
    setExtrasSel((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));
  }

  function addFromModal() {
    if (!activeProduct) return;
    if (!business.isOpen) return setModalError('El negocio está cerrado en este momento.');
    if (missingGroup) return setModalError(`Elige "${missingGroup.name}" para continuar.`);
    if (isSoldOut(activeProduct)) return setModalError('Este producto está agotado.');

    const opts: CartOption[] = [];
    for (const g of activeProduct.options) {
      const choice = optionSel[g.name];
      if (!choice) continue;
      const c = g.choices.find((x) => x.name === choice);
      if (!c) continue;
      opts.push({
        group: g.name,
        choice: c.name,
        label: `${g.name}: ${c.name}${c.price ? ` (+${money(c.price, cur)})` : ''}`,
        price: Number(c.price) || 0,
      });
    }
    const ex: OptionChoice[] = activeProduct.extras
      .filter((e) => extrasSel.includes(e.name))
      .map((e) => ({ name: e.name, price: Number(e.price) || 0 }));
    const variant = activeProduct.variants.length > 0 ? variantName : null;

    addLine({
      productId: activeProduct.id,
      name: activeProduct.name,
      image: activeProduct.image_url,
      unitPrice: modalUnitPrice,
      variant,
      options: opts,
      extras: ex,
      notes: lineNotes.trim() || null,
      quantity: Math.min(modalQtyCap, lineQty),
    });
    setActiveProduct(null);
  }

  // ---------- Checkout ----------
  const [fulfillment, setFulfillment] = React.useState<'pickup' | 'delivery'>('pickup');
  const [zoneId, setZoneId] = React.useState('');
  const [customerName, setCustomerName] = React.useState('');
  const [customerPhone, setCustomerPhone] = React.useState('');
  const [customerAddress, setCustomerAddress] = React.useState('');
  const [orderNotes, setOrderNotes] = React.useState('');
  const [scheduledFor, setScheduledFor] = React.useState('');
  const [minScheduled, setMinScheduled] = React.useState('');
  const [couponInput, setCouponInput] = React.useState('');
  const [coupon, setCoupon] = React.useState<CouponState | null>(null);
  const [couponError, setCouponError] = React.useState<string | null>(null);
  const [couponLoading, setCouponLoading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [checkoutError, setCheckoutError] = React.useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = React.useState<string | null>(null);
  const [tipPercent, setTipPercent] = React.useState<number>(0);
  const [tipCustom, setTipCustom] = React.useState('');

  React.useEffect(() => {
    setMinScheduled(toLocalInputValue(new Date(Date.now() + 10 * 60 * 1000)));
  }, []);

  // Si el carrito queda vacío, cerramos el drawer y limpiamos cupón.
  React.useEffect(() => {
    if (hydrated && cart.length === 0) {
      setCoupon(null);
      setCouponError(null);
      setCartOpen(false);
    }
  }, [cart.length, hydrated]);

  const selectedZone = activeZones.find((z) => z.id === zoneId) ?? null;
  const needsZone = fulfillment === 'delivery' && activeZones.length > 0;
  const deliveryCost = fulfillment === 'delivery' ? Number(selectedZone ? selectedZone.cost : business.deliveryCost) || 0 : 0;
  const deliveryMin = fulfillment === 'delivery' ? Number(selectedZone ? selectedZone.min_order : business.deliveryMin) || 0 : 0;
  const deliveryBelowMin = fulfillment === 'delivery' && subtotal < deliveryMin;
  const missingZone = needsZone && !selectedZone;

  const discount = React.useMemo(() => {
    if (!coupon) return 0;
    if (coupon.type === 'percentage') return round2(Math.min(subtotal, (subtotal * coupon.value) / 100));
    return round2(Math.min(subtotal, coupon.value));
  }, [coupon, subtotal]);

  const paymentDiscountPercent = React.useMemo(() => {
    if (!paymentMethod) return 0;
    const pm = paymentMethods.find((m) => m.method_type === paymentMethod);
    return pm ? Number(pm.discount_percent) || 0 : 0;
  }, [paymentMethod, paymentMethods]);

  const paymentDiscount = React.useMemo(() => {
    if (paymentDiscountPercent <= 0) return 0;
    return round2((subtotal * paymentDiscountPercent) / 100);
  }, [subtotal, paymentDiscountPercent]);

  const tipAmount = React.useMemo(() => {
    if (!tipSettings?.enabled || tipPercent <= 0) return 0;
    return round2((subtotal * tipPercent) / 100);
  }, [subtotal, tipPercent, tipSettings]);

  const total = Math.max(0, round2(subtotal - discount - paymentDiscount + deliveryCost + tipAmount));

  function chooseFulfillment(mode: 'pickup' | 'delivery') {
    setFulfillment(mode);
    setCheckoutError(null);
    if (mode === 'delivery' && activeZones.length === 1) setZoneId(activeZones[0].id);
  }

  async function applyCoupon(raw?: string) {
    const code = (raw ?? couponInput).trim().toUpperCase();
    if (!code) {
      setCouponError('Escribe un código de cupón.');
      return;
    }
    if (subtotal <= 0) {
      setCouponError('Agrega productos antes de aplicar el cupón.');
      return;
    }
    setCouponLoading(true);
    setCouponError(null);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: business.slug, code, subtotal }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok: true; code: string; type: 'percentage' | 'fixed'; value: number; discount: number; description: string }
        | { ok: false; error?: string }
        | null;
      if (!res.ok || !data || !data.ok) {
        setCoupon(null);
        setCouponError((data && 'error' in data && data.error) || 'Cupón no válido.');
        return;
      }
      setCoupon({ code: data.code, type: data.type, value: data.value });
      setCouponInput(data.code);
      toast.success(`Cupón aplicado: ${data.description}`);
    } catch {
      setCouponError('Error de conexión al validar el cupón.');
    } finally {
      setCouponLoading(false);
    }
  }

  function removeCoupon() {
    setCoupon(null);
    setCouponInput('');
    setCouponError(null);
  }

  function couponText(c: PublicCoupon) {
    return c.type === 'percentage'
      ? `${c.value}% de descuento en tu pedido`
      : `${money(c.value, cur)} de descuento en tu pedido`;
  }

  async function quickApplyCoupon(c: PublicCoupon) {
    setCouponInput(c.code);
    try {
      await navigator.clipboard?.writeText(c.code);
    } catch {
      // portapapeles no disponible: el código queda escrito en el checkout
    }
    if (cart.length === 0) {
      toast.success(`Cupón ${c.code} copiado. Se aplicará al finalizar tu pedido.`);
      return;
    }
    await applyCoupon(c.code);
  }

  const activeCoupons = React.useMemo(
    () => (features.coupons ? coupons.filter((c) => c && c.code && c.value > 0) : []),
    [features.coupons, coupons]
  );

  async function submitOrder(e: React.FormEvent) {
    e.preventDefault();
    setCheckoutError(null);
    if (!business.isOpen) {
      setCheckoutError('El negocio está cerrado en este momento. Vuelve en horario de atención.');
      return;
    }
    if (cart.length === 0) return;
    if (customerName.trim().length < 2) {
      setCheckoutError('Escribe tu nombre para el pedido.');
      return;
    }
    if (customerPhone.replace(/\D/g, '').length < 5) {
      setCheckoutError('Escribe un teléfono de contacto válido.');
      return;
    }
    if (fulfillment === 'delivery') {
      if (missingZone) {
        setCheckoutError('Elige tu zona de entrega.');
        return;
      }
      if (deliveryBelowMin) {
        setCheckoutError(`El pedido mínimo para delivery es ${money(deliveryMin, cur)}.`);
        return;
      }
      if (customerAddress.trim().length < 5) {
        setCheckoutError('Escribe la dirección de entrega.');
        return;
      }
    }
    let scheduledIso: string | null = null;
    if (features.scheduled && scheduledFor) {
      const when = new Date(scheduledFor);
      if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() + 10 * 60 * 1000) {
        setCheckoutError('Elige una hora de entrega con al menos 10 minutos de margen.');
        return;
      }
      scheduledIso = when.toISOString();
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: business.slug,
          customer: {
            name: customerName.trim(),
            phone: customerPhone.trim(),
            address: fulfillment === 'delivery' ? customerAddress.trim() : null,
          },
          items: cart.map((l) => ({
            productId: l.productId,
            quantity: l.quantity,
            variant: l.variant,
            options: l.options.map((o) => ({ group: o.group, choice: o.choice })),
            extras: l.extras.map((e) => e.name),
            notes: l.notes,
          })),
          couponCode: coupon?.code ?? null,
          fulfillment,
          zoneId: fulfillment === 'delivery' && selectedZone ? selectedZone.id : null,
          notes: orderNotes.trim() || null,
          scheduledFor: scheduledIso,
          paymentMethod: paymentMethod as CreateOrderInput['paymentMethod'],
          tipPercent,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok: true; orderId: string; whatsappUrl: string | null; total: number; currency: string }
        | { ok: false; error?: string }
        | null;
      if (!res.ok || !data || !data.ok) {
        setCheckoutError((data && 'error' in data && data.error) || 'No pudimos guardar tu pedido. Inténtalo de nuevo.');
        return;
      }

      // Si el método de pago requiere redirección, redirigir a la pasarela
      const pm = paymentMethods.find((m) => m.method_type === paymentMethod);
      if (pm && (paymentMethod === 'paypal' || paymentMethod === 'stripe' || paymentMethod === 'mercadopago' || paymentMethod === 'custom')) {
        const accountInfo = pm.account_info || {};
        let redirectUrl = '';
        if (paymentMethod === 'paypal') {
          const base = String(accountInfo.paypal_me_link || '');
          if (base) redirectUrl = `${base.replace(/\/$/, '')}/${data.total.toFixed(2)}`;
        } else if (paymentMethod === 'stripe') {
          redirectUrl = String(accountInfo.payment_link || '');
        } else if (paymentMethod === 'mercadopago') {
          redirectUrl = String(accountInfo.payment_link || '');
        } else if (paymentMethod === 'custom') {
          redirectUrl = String(accountInfo.payment_url || '');
        }
        if (redirectUrl) {
          if (isDemo) {
            toast.info('Este es un menú demo. En un menú real, serías redirigido a la pasarela de pago. ¡Crea tu propio menú gratis para probarlo!');
          } else {
            // Abrir en nueva pestaña y mostrar éxito
            window.open(redirectUrl, '_blank', 'noopener,noreferrer');
          }
        }
      }

      setSuccess({
        orderId: data.orderId,
        shortId: shortOrderId(data.orderId),
        whatsappUrl: data.whatsappUrl,
        total: data.total,
        currency: data.currency,
      });
      setCart([]);
      setCartOpen(false);
      setCoupon(null);
      setCouponInput('');
      setOrderNotes('');
      setScheduledFor('');
      setCheckoutError(null);
    } catch {
      setCheckoutError('Error de conexión. Revisa tu internet e inténtalo de nuevo.');
    } finally {
      setSubmitting(false);
    }
  }

  function trackWhatsAppClick() {
    try {
      let vid = '';
      try { vid = localStorage.getItem('qbite_vid') || ''; } catch { /* ignore */ }
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ slug: business.slug, event: 'whatsapp_click', visitorId: vid || undefined }),
      }).catch(() => undefined);
    } catch {
      // ignore
    }
  }

  // ============================================================
  // Render
  // ============================================================
  return (
    <div
      className="menu-root min-h-screen pb-32"
      data-menu-theme={business.theme}
      data-testid="menu-root"
    >
      {/* HERO */}
      <header className="mx-auto max-w-5xl px-4 pt-4 sm:pt-6">
        <div
          className="relative h-[300px] overflow-hidden rounded-[30px] border shadow-[0_24px_60px_-32px_rgba(0,0,0,0.55)] sm:h-[360px]"
          style={{ borderColor: 'var(--m-border)' }}
          data-testid="menu-cover"
        >
          {heroImage ? (
            <img src={heroImage} alt="" className="absolute inset-0 h-full w-full scale-[1.02] object-cover object-center" />
          ) : (
            <div
              aria-hidden
              className="absolute inset-0"
              style={{
                background: `linear-gradient(135deg, var(--m-accent) 0%, color-mix(in srgb, var(--m-accent) 55%, var(--m-surface-2)) 60%, var(--m-bg) 100%)`,
              }}
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.32) 38%, rgba(0,0,0,0.72) 72%, rgba(0,0,0,0.9) 100%)',
            }}
            aria-hidden
          />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent" aria-hidden />
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold text-white shadow-sm',
                business.isOpen ? 'bg-emerald-600' : 'bg-red-600'
              )}
              data-testid="open-badge"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden />
              {business.isOpen ? 'Abierto ahora' : 'Cerrado ahora'}
            </span>
            {business.deliveryTime && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/35 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm">
                <Clock className="h-3.5 w-3.5" aria-hidden /> {business.deliveryTime}
              </span>
            )}
          </div>

          <div className="relative flex h-full flex-col justify-end p-5 text-white sm:p-8">
            <div className="flex items-center gap-3.5">
              {business.logoUrl ? (
                <img
                  src={business.logoUrl}
                  alt={`Logo de ${business.name}`}
                  className="h-16 w-16 shrink-0 rounded-2xl border border-white/30 bg-white/10 object-cover shadow-lg"
                />
              ) : (
                <span
                  className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-white/30 bg-white/15 text-3xl font-black shadow-lg backdrop-blur-sm"
                  aria-hidden
                >
                  {business.name.trim().charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <h1 className="break-words text-[34px] font-semibold leading-[1.02] tracking-tight drop-shadow-sm sm:text-5xl" data-testid="menu-title">
                  {business.name}
                </h1>
                {business.address && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-sm text-white/85">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span className="truncate">{business.address}</span>
                  </p>
                )}
              </div>
            </div>
            {business.welcomeMessage && (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/90 [text-wrap:pretty] sm:text-[15px]">{business.welcomeMessage}</p>
            )}
          </div>
        </div>

        {features.watermark && (
          <div className="mt-3 flex justify-center">
            <Link
              href="/"
              data-testid="qbite-watermark"
              className="m-chip text-[11px] transition-opacity hover:opacity-80"
              title="Crea tu propio menú digital con Qbite"
            >
              <span className="font-black">Qbite</span> · Menú hecho con Qbite. Crea el tuyo gratis
            </Link>
          </div>
        )}
      </header>

      {/* CUPONES DISPONIBLES */}
      {activeCoupons.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 pt-4" aria-label="Cupones disponibles" data-testid="coupons-strip">
          <div className="menu-scroll flex items-stretch gap-2.5 overflow-x-auto pb-1.5">
            {activeCoupons.map((c) => {
              const applied = coupon?.code === c.code;
              return (
                <div
                  key={c.id}
                  className="flex shrink-0 items-center gap-2.5 rounded-2xl border border-dashed px-3.5 py-2.5"
                  style={{ borderColor: 'var(--m-accent)', background: 'var(--m-accent-soft)' }}
                  data-testid={`coupon-chip-${c.code}`}
                >
                  <TicketPercent className="h-4 w-4 shrink-0" style={{ color: 'var(--m-accent-strong)' }} aria-hidden />
                  <div className="leading-tight">
                    <p className="text-[13px] font-black tracking-wide" style={{ color: 'var(--m-accent-strong)' }}>
                      {c.code}
                    </p>
                    <p className="m-muted text-[11px] font-semibold">{couponText(c)}</p>
                  </div>
                  <button
                    type="button"
                    className="m-chip ml-1 shrink-0"
                    style={{ color: 'var(--m-accent-strong)', borderColor: 'var(--m-accent)' }}
                    onClick={() => quickApplyCoupon(c)}
                    data-testid={`use-coupon-${c.code}`}
                  >
                    {applied ? 'Aplicado' : 'Usar cupón'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* NAV DE SECCIONES */}
      {(visibleSections.length > 0 || featured.length > 0) && (
        <nav
          className="sticky top-0 z-30 mt-4 border-y backdrop-blur"
          style={{ backgroundColor: 'color-mix(in srgb, var(--m-bg) 94%, transparent)', borderColor: 'var(--m-border)' }}
          aria-label="Secciones del menú"
        >
          <div className="menu-scroll mx-auto flex max-w-5xl gap-2 overflow-x-auto px-4 py-3">
            {featured.length > 0 && (
              <button
                type="button"
                className="m-chip shrink-0"
                onClick={() => scrollToId('sec-destacados')}
              >
                <Flame className="h-3.5 w-3.5" aria-hidden /> Lo más pedido
              </button>
            )}
            {visibleSections.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setActiveSection(s.id);
                  scrollToId(`sec-${s.id}`);
                }}
                className={cn('m-chip shrink-0', activeSection === s.id && 'm-chip-active')}
                data-testid={`nav-${s.id}`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </nav>
      )}

      <main className="mx-auto max-w-5xl px-4 pt-6">
        {/* Aviso de cerrado */}
        {!business.isOpen && (
          <div className="m-card-soft mb-6 flex items-start gap-3 p-4" role="status" data-testid="closed-banner">
            <Clock className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--m-accent-strong)' }} aria-hidden />
            <div className="text-sm leading-relaxed">
              <p className="font-extrabold">Estamos cerrados en este momento.</p>
              <p className="m-muted mt-0.5">
                Puedes ver nuestro menú, pero los pedidos se activan cuando abrimos
                {business.hoursActive ? ` (horario ${business.openTime} a ${business.closeTime}).` : '.'}
              </p>
            </div>
          </div>
        )}

        {/* LO MÁS PEDIDO */}
        {featured.length > 0 && (
          <section id="sec-destacados" className="mb-8 scroll-mt-[70px]" data-testid="featured-rail" aria-labelledby="featured-title">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: 'var(--m-accent-strong)' }}>
                  Promociones y favoritos
                </p>
                <h2 id="featured-title" className="mt-0.5 flex items-center gap-2 text-2xl font-semibold sm:text-3xl">
                  <Flame className="h-6 w-6" style={{ color: 'var(--m-accent-strong)' }} aria-hidden />
                  Lo más pedido
                </h2>
              </div>
              <span className="m-muted hidden text-xs sm:block">Desliza para ver más →</span>
            </div>
            <div className="menu-scroll -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2">
              {featured.map((p) => {
                const soldOut = isSoldOut(p);
                const simple = isSimpleProduct(p);
                const price = productFrom(p);
                return (
                  <div
                    key={p.id}
                    className="m-card w-[200px] shrink-0 snap-start overflow-hidden sm:w-[224px]"
                    data-testid={`featured-${p.id}`}
                  >
                    <button
                      type="button"
                      onClick={() => openProduct(p)}
                      className="relative block h-[124px] w-full overflow-hidden text-left"
                      aria-label={`Ver ${p.name}`}
                    >
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]" loading="lazy" />
                      ) : (
                        <span className="grid h-full w-full place-items-center text-3xl font-black opacity-30" style={{ backgroundColor: 'var(--m-surface-2)' }}>
                          {p.name.charAt(0)}
                        </span>
                      )}
                      {p.badge && <span className="m-badge absolute left-2.5 top-2.5">{p.badge}</span>}
                      {soldOut && (
                        <span className="absolute inset-0 grid place-items-center bg-black/55 text-xs font-extrabold uppercase tracking-wide text-white">
                          Agotado
                        </span>
                      )}
                    </button>
                    <div className="p-3">
                      <button type="button" onClick={() => openProduct(p)} className="block w-full text-left">
                        <p className="line-clamp-2 min-h-[40px] text-sm font-extrabold leading-snug">{p.name}</p>
                      </button>
                      <div className="mt-2 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-base font-black leading-none" style={{ color: 'var(--m-accent-strong)' }}>
                            {p.variants.length > 0 && <span className="mr-1 text-[11px] font-bold opacity-80">Desde</span>}
                            {money(price, cur)}
                          </p>
                          {p.old_price !== null && p.old_price > price && (
                            <p className="m-muted mt-1 text-xs line-through">{money(p.old_price, cur)}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          className="m-btn-soft min-h-[40px] shrink-0 px-3"
                          disabled={soldOut || !business.isOpen}
                          onClick={() => (simple ? addSimpleProduct(p) : openProduct(p))}
                          aria-label={simple ? `Agregar ${p.name} al pedido` : `Elegir opciones de ${p.name}`}
                          data-testid={`featured-add-${p.id}`}
                        >
                          {soldOut ? 'Agotado' : simple ? <Plus className="h-4 w-4" aria-hidden /> : 'Elegir'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* SECCIONES */}
        {products.length === 0 ? (
          <div className="m-card p-10 text-center">
            <h2 className="text-2xl font-semibold">Menú en preparación</h2>
            <p className="m-muted mt-2 text-sm">Este negocio todavía no ha publicado productos. Vuelve pronto.</p>
          </div>
        ) : (
          <div className="space-y-9">
            {visibleSections.map((section) => {
              const list = products
                .filter((p) => p.section_id === section.id)
                .sort((a, b) => a.position - b.position);
              return (
                <section key={section.id} id={`sec-${section.id}`} className="scroll-mt-[70px]" data-testid={`section-${section.id}`}>
                  <div className="mb-3 flex flex-wrap items-center gap-2.5">
                    <h2 className="text-2xl font-semibold tracking-tight sm:text-[28px]">{section.name}</h2>
                    {section.prep_time && (
                      <span className="m-chip">
                        <Clock className="h-3 w-3" aria-hidden /> {section.prep_time}
                      </span>
                    )}
                    <span className="m-muted text-xs font-semibold">
                      {list.length} producto{list.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {list.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        currency={cur}
                        secondary={secondary}
                        open={business.isOpen}
                        onOpen={() => openProduct(p)}
                        onQuickAdd={() => addSimpleProduct(p)}
                      />
                    ))}
                  </div>
                </section>
              );
            })}

            {unassigned.length > 0 && (
              <section id="sec-otros" className="scroll-mt-[70px]" data-testid="section-unassigned">
                <div className="mb-3 flex items-center gap-2.5">
                  <h2 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Más opciones</h2>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {unassigned.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      currency={cur}
                      secondary={secondary}
                      open={business.isOpen}
                      onOpen={() => openProduct(p)}
                      onQuickAdd={() => addSimpleProduct(p)}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* INFORMACIÓN DEL NEGOCIO */}
        <section className="m-card-soft mt-10 p-5 sm:p-6" aria-label="Información del negocio">
          <h2 className="text-xl font-semibold">Información</h2>
          <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            {business.address && (
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--m-accent-strong)' }} aria-hidden />
                <div>
                  <p className="font-extrabold">Dirección</p>
                  <p className="m-muted mt-0.5">{business.address}</p>
                  {business.mapUrl && (
                    <a href={business.mapUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-bold underline" style={{ color: 'var(--m-accent-strong)' }}>
                      Ver en el mapa
                    </a>
                  )}
                </div>
              </div>
            )}
            {business.hoursActive && (
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--m-accent-strong)' }} aria-hidden />
                <div>
                  <p className="font-extrabold">Horario</p>
                  <p className="m-muted mt-0.5">
                    Todos los días de {business.openTime} a {business.closeTime}
                  </p>
                </div>
              </div>
            )}
            {deliveryAvailable && (
              <div className="flex items-start gap-2.5">
                <Truck className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--m-accent-strong)' }} aria-hidden />
                <div>
                  <p className="font-extrabold">Delivery y recogida</p>
                  <p className="m-muted mt-0.5">
                    {business.deliveryZone ? `${business.deliveryZone}. ` : ''}
                    {business.deliveryCost > 0 ? `Envío desde ${money(business.deliveryCost, cur)}` : 'Envío gratis'}
                    {business.deliveryMin > 0 ? ` · Pedido mínimo ${money(business.deliveryMin, cur)}` : ''}
                    {business.deliveryTime ? ` · ${business.deliveryTime}` : ''}. También puedes recoger en el local.
                  </p>
                </div>
              </div>
            )}
            {(business.phone || business.whatsapp) && (
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--m-accent-strong)' }} aria-hidden />
                <div>
                  <p className="font-extrabold">Contacto</p>
                  {business.phone && <p className="m-muted mt-0.5">{business.phone}</p>}
                  {business.whatsapp && (
                    <a
                      href={`https://wa.me/${business.whatsapp.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold underline"
                      style={{ color: 'var(--m-accent-strong)' }}
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden /> Escríbenos por WhatsApp
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
          {features.watermark && (
            <p className="m-muted mt-5 border-t pt-4 text-xs" style={{ borderColor: 'var(--m-border)' }}>
              Este menú fue creado con{' '}
              <Link href="/" className="font-extrabold underline" style={{ color: 'var(--m-accent-strong)' }}>
                Qbite
              </Link>
              . Crea tu menú digital con pedidos por WhatsApp gratis.
            </p>
          )}
        </section>
      </main>

      {/* BARRA FLOTANTE DEL CARRITO */}
      {cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="m-btn mx-auto flex w-full max-w-md justify-between px-5 shadow-2xl"
            data-testid="cart-bar"
            aria-label={`Ver mi pedido: ${cartCount} productos, total ${money(total, cur)}`}
          >
            <span className="flex items-center gap-2">
              <span className="grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-black" style={{ backgroundColor: 'var(--m-accent-fg)', color: 'var(--m-accent)' }} data-testid="cart-count">
                {cartCount}
              </span>
              Ver mi pedido
            </span>
            <span data-testid="cart-bar-total">{money(total, cur)}</span>
          </button>
        </div>
      )}

      {/* MODAL DE PRODUCTO */}
      {activeProduct && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={activeProduct.name} data-testid="product-modal">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Cerrar" onClick={() => setActiveProduct(null)} />
          <div className="relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border shadow-2xl sm:rounded-3xl" style={{ backgroundColor: 'var(--m-surface)', borderColor: 'var(--m-border)', color: 'var(--m-text)' }}>
            <div className="menu-scroll overflow-y-auto">
              {activeProduct.image_url ? (
                <div className="relative h-44 w-full sm:h-52">
                  <img src={activeProduct.image_url} alt={activeProduct.name} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" aria-hidden />
                  {activeProduct.badge && <span className="m-badge absolute bottom-3 left-4">{activeProduct.badge}</span>}
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => setActiveProduct(null)}
                className="absolute right-3 top-3 z-20 grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-black/55 text-white hover:bg-black/75"
                aria-label="Cerrar"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>

              <div className="space-y-5 p-5">
                <div>
                  <h2 className="text-2xl font-semibold leading-tight">{activeProduct.name}</h2>
                  {activeProduct.description && <p className="m-muted mt-1.5 text-sm leading-relaxed">{activeProduct.description}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-lg font-black" style={{ color: 'var(--m-accent-strong)' }}>
                      {money(modalUnitPrice, cur)}
                    </span>
                    {activeProduct.old_price !== null && activeProduct.old_price > activeProduct.price && (
                      <span className="m-muted text-sm line-through">{money(activeProduct.old_price, cur)}</span>
                    )}
                    {activeProduct.prep_time && (
                      <span className="m-chip">
                        <Clock className="h-3 w-3" aria-hidden /> {activeProduct.prep_time}
                      </span>
                    )}
                  </div>
                  {activeProduct.stock !== null && activeProduct.stock !== undefined && activeProduct.stock > 0 && activeProduct.stock <= 10 && (
                    <p className="mt-1.5 text-xs font-bold" style={{ color: 'var(--m-accent-strong)' }}>
                      Quedan {activeProduct.stock} unidades
                    </p>
                  )}
                </div>

                {/* Variantes */}
                {activeProduct.variants.length > 0 && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-extrabold">
                      Elige el tamaño o variante <span style={{ color: 'var(--m-accent-strong)' }}>*</span>
                    </legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {activeProduct.variants.map((v) => {
                        const checked = variantName === v.name;
                        return (
                          <label
                            key={v.name}
                            className={cn(
                              'flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm transition-colors',
                              checked ? 'font-extrabold' : 'font-semibold'
                            )}
                            style={{
                              borderColor: checked ? 'var(--m-accent)' : 'var(--m-border)',
                              backgroundColor: checked ? 'var(--m-accent-soft)' : 'var(--m-surface)',
                            }}
                          >
                            <span className="flex items-center gap-2.5">
                              <input
                                type="radio"
                                name="variant"
                                className="m-radio h-4 w-4"
                                checked={checked}
                                onChange={() => {
                                  setVariantName(v.name);
                                  setModalError(null);
                                }}
                                data-testid={`variant-${v.name}`}
                              />
                              {v.name}
                            </span>
                            <span className="whitespace-nowrap">{money(v.price, cur)}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                )}

                {/* Grupos de opciones */}
                {activeProduct.options.map((g) => (
                  <fieldset key={g.name} data-testid={`option-group-${g.name}`}>
                    <legend className="mb-2 flex flex-wrap items-center gap-2 text-sm font-extrabold">
                      {g.name}
                      {g.required ? (
                        <span className="m-badge-outline">Obligatorio</span>
                      ) : (
                        <span className="m-chip px-2 py-0.5 text-[10px]">Opcional</span>
                      )}
                    </legend>
                    <div className="space-y-2">
                      {g.choices.map((c) => {
                        const checked = optionSel[g.name] === c.name;
                        return (
                          <label
                            key={c.name}
                            className="flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm transition-colors"
                            style={{
                              borderColor: checked ? 'var(--m-accent)' : 'var(--m-border)',
                              backgroundColor: checked ? 'var(--m-accent-soft)' : 'var(--m-surface)',
                              fontWeight: checked ? 800 : 600,
                            }}
                          >
                            <span className="flex items-center gap-2.5">
                              <input
                                type="radio"
                                name={`opt-${g.name}`}
                                className="m-radio h-4 w-4"
                                checked={checked}
                                onChange={() => {
                                  setOptionSel((prev) => ({ ...prev, [g.name]: c.name }));
                                  setModalError(null);
                                }}
                                data-testid={`option-${g.name}-${c.name}`}
                              />
                              {c.name}
                            </span>
                            {Number(c.price) > 0 && <span className="whitespace-nowrap">+{money(c.price, cur)}</span>}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}

                {/* Extras */}
                {activeProduct.extras.length > 0 && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-extrabold">
                      Extras <span className="m-muted ml-1 text-xs font-semibold">(opcional, puedes elegir varios)</span>
                    </legend>
                    <div className="space-y-2">
                      {activeProduct.extras.map((e) => {
                        const checked = extrasSel.includes(e.name);
                        return (
                          <label
                            key={e.name}
                            className="flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm transition-colors"
                            style={{
                              borderColor: checked ? 'var(--m-accent)' : 'var(--m-border)',
                              backgroundColor: checked ? 'var(--m-accent-soft)' : 'var(--m-surface)',
                              fontWeight: checked ? 800 : 600,
                            }}
                          >
                            <span className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                className="m-radio h-4 w-4 rounded"
                                checked={checked}
                                onChange={() => toggleExtra(e.name)}
                                data-testid={`extra-${e.name}`}
                              />
                              {e.name}
                            </span>
                            <span className="whitespace-nowrap">+{money(e.price, cur)}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                )}

                {/* Notas */}
                <div>
                  <label htmlFor="line-notes" className="mb-1.5 block text-sm font-extrabold">
                    Notas para este producto <span className="m-muted font-semibold">(opcional)</span>
                  </label>
                  <textarea
                    id="line-notes"
                    className="m-input min-h-[72px]"
                    value={lineNotes}
                    onChange={(e) => setLineNotes(e.target.value)}
                    placeholder="Ej. sin cebolla, sin picante, salsa aparte…"
                    maxLength={240}
                    rows={2}
                  />
                </div>

                {modalError && (
                  <p className="rounded-xl px-3.5 py-2.5 text-sm font-semibold" style={{ backgroundColor: 'var(--m-accent-soft)', color: 'var(--m-accent-strong)' }} role="alert">
                    {modalError}
                  </p>
                )}
              </div>
            </div>

            {/* Footer del modal */}
            <div className="flex items-center gap-3 border-t p-4" style={{ borderColor: 'var(--m-border)', backgroundColor: 'var(--m-surface)' }}>
              <div className="flex items-center gap-1 rounded-full border p-1" style={{ borderColor: 'var(--m-border)' }}>
                <button
                  type="button"
                  className="grid h-10 w-10 place-items-center rounded-full disabled:opacity-40"
                  onClick={() => setLineQty((q) => Math.max(1, q - 1))}
                  disabled={lineQty <= 1}
                  aria-label="Quitar una unidad"
                >
                  <Minus className="h-4 w-4" aria-hidden />
                </button>
                <span className="w-7 text-center text-sm font-black" data-testid="modal-qty">
                  {lineQty}
                </span>
                <button
                  type="button"
                  className="grid h-10 w-10 place-items-center rounded-full disabled:opacity-40"
                  onClick={() => setLineQty((q) => Math.min(modalQtyCap, q + 1))}
                  disabled={lineQty >= modalQtyCap}
                  aria-label="Agregar una unidad"
                >
                  <Plus className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <button
                type="button"
                className="m-btn flex-1"
                onClick={addFromModal}
                disabled={!business.isOpen || isSoldOut(activeProduct) || Boolean(missingGroup)}
                data-testid="modal-add"
              >
                {isSoldOut(activeProduct)
                  ? 'Agotado'
                  : !business.isOpen
                    ? 'Cerrado ahora'
                    : missingGroup
                      ? `Elige "${missingGroup.name}"`
                      : `Agregar · ${money(round2(modalUnitPrice * lineQty), cur)}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER DEL PEDIDO */}
      {cartOpen && cart.length > 0 && (
        <div className="fixed inset-0 z-[70] flex justify-end" role="dialog" aria-modal="true" aria-label="Tu pedido" data-testid="cart-drawer">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Cerrar pedido" onClick={() => setCartOpen(false)} />
          <aside
            className="relative z-10 flex h-[100dvh] w-full max-w-md flex-col border-l shadow-2xl"
            style={{ backgroundColor: 'var(--m-surface)', borderColor: 'var(--m-border)', color: 'var(--m-text)' }}
          >
            <div className="flex items-center justify-between gap-3 border-b px-5 py-4" style={{ borderColor: 'var(--m-border)' }}>
              <div>
                <h2 className="text-2xl font-semibold leading-tight">Tu pedido</h2>
                <p className="m-muted text-xs font-semibold">
                  {cartCount} producto{cartCount === 1 ? '' : 's'} en el carrito
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="grid h-11 w-11 place-items-center rounded-full border"
                style={{ borderColor: 'var(--m-border)' }}
                aria-label="Cerrar pedido"
                data-testid="close-cart"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <form onSubmit={submitOrder} className="flex min-h-0 flex-1 flex-col" noValidate>
              <div className="menu-scroll flex-1 space-y-6 overflow-y-auto px-5 py-5">
                {/* Líneas */}
                <div>
                  <h3 className="mb-2 text-sm font-extrabold uppercase tracking-wide">Productos</h3>
                  <ul className="space-y-3" data-testid="cart-lines">
                    {cart.map((l) => (
                      <li key={l.key} className="rounded-2xl border p-3" style={{ borderColor: 'var(--m-border)' }}>
                        <div className="flex items-start gap-3">
                          <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl" style={{ backgroundColor: 'var(--m-surface-2)' }}>
                            {l.image ? (
                              <img src={l.image} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <span className="text-lg font-black opacity-40">{l.name.charAt(0)}</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-extrabold leading-snug">
                              {l.name}
                              {l.variant ? ` (${l.variant})` : ''}
                            </p>
                            {l.options.map((o, i) => (
                              <p key={i} className="m-muted mt-0.5 text-xs leading-relaxed">
                                {o.label}
                              </p>
                            ))}
                            {l.extras.map((e, i) => (
                              <p key={`e-${i}`} className="m-muted mt-0.5 text-xs leading-relaxed">
                                + {e.name}
                                {e.price ? ` (${money(e.price, cur)})` : ''}
                              </p>
                            ))}
                            {l.notes && (
                              <p className="m-muted mt-0.5 text-xs italic leading-relaxed">Nota: {l.notes}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeLine(l.key)}
                            className="grid h-9 w-9 shrink-0 place-items-center rounded-full opacity-70 hover:opacity-100"
                            aria-label={`Quitar ${l.name}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </button>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 rounded-full border p-0.5" style={{ borderColor: 'var(--m-border)' }}>
                            <button
                              type="button"
                              className="grid h-9 w-9 place-items-center rounded-full"
                              onClick={() => changeQty(l.key, -1)}
                              aria-label={`Quitar una unidad de ${l.name}`}
                            >
                              <Minus className="h-3.5 w-3.5" aria-hidden />
                            </button>
                            <span className="w-6 text-center text-sm font-black">{l.quantity}</span>
                            <button
                              type="button"
                              className="grid h-9 w-9 place-items-center rounded-full"
                              onClick={() => changeQty(l.key, 1)}
                              aria-label={`Agregar una unidad de ${l.name}`}
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          </div>
                          <span className="text-sm font-black">{money(round2(l.unitPrice * l.quantity), cur)}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Tipo de entrega */}
                <div>
                  <h3 className="mb-2 text-sm font-extrabold uppercase tracking-wide">¿Cómo lo quieres?</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => chooseFulfillment('pickup')}
                      className={cn('m-btn-outline flex-col gap-0.5 py-3 text-sm', fulfillment === 'pickup' && 'ring-2')}
                      style={
                        fulfillment === 'pickup'
                          ? { borderColor: 'var(--m-accent)', backgroundColor: 'var(--m-accent-soft)', color: 'var(--m-accent-strong)' }
                          : undefined
                      }
                      aria-pressed={fulfillment === 'pickup'}
                      data-testid="fulfillment-pickup"
                    >
                      <span className="flex items-center gap-1.5 font-extrabold">
                        <ShoppingBag className="h-4 w-4" aria-hidden /> Recoger en el local
                      </span>
                      <span className="text-[11px] font-semibold opacity-75">Sin costo de envío</span>
                    </button>
                    {deliveryAvailable && (
                      <button
                        type="button"
                        onClick={() => chooseFulfillment('delivery')}
                        className={cn('m-btn-outline flex-col gap-0.5 py-3 text-sm', fulfillment === 'delivery' && 'ring-2')}
                        style={
                          fulfillment === 'delivery'
                            ? { borderColor: 'var(--m-accent)', backgroundColor: 'var(--m-accent-soft)', color: 'var(--m-accent-strong)' }
                            : undefined
                        }
                        aria-pressed={fulfillment === 'delivery'}
                        data-testid="fulfillment-delivery"
                      >
                        <span className="flex items-center gap-1.5 font-extrabold">
                          <Truck className="h-4 w-4" aria-hidden /> Delivery
                        </span>
                        <span className="text-[11px] font-semibold opacity-75">
                          {business.deliveryTime ? business.deliveryTime : 'A domicilio'}
                        </span>
                      </button>
                    )}
                  </div>

                  {fulfillment === 'delivery' && (
                    <div className="mt-3 space-y-3 rounded-2xl border p-3.5" style={{ borderColor: 'var(--m-border)', backgroundColor: 'var(--m-surface-2)' }}>
                      {activeZones.length > 0 ? (
                        <div>
                          <label htmlFor="co-zone" className="mb-1.5 block text-sm font-extrabold">
                            Zona de entrega <span style={{ color: 'var(--m-accent-strong)' }}>*</span>
                          </label>
                          <select
                            id="co-zone"
                            className="m-input"
                            value={zoneId}
                            onChange={(e) => {
                              setZoneId(e.target.value);
                              setCheckoutError(null);
                            }}
                            data-testid="checkout-zone"
                          >
                            <option value="">Elige tu zona…</option>
                            {activeZones.map((z) => (
                              <option key={z.id} value={z.id}>
                                {z.name} — envío {money(z.cost, cur)} (mín. {money(z.min_order, cur)})
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <p className="m-muted flex items-start gap-2 text-xs leading-relaxed">
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                          <span>
                            {business.deliveryZone ? `Zona de entrega: ${business.deliveryZone}. ` : ''}
                            Envío {business.deliveryCost > 0 ? money(business.deliveryCost, cur) : 'gratis'}
                            {business.deliveryMin > 0 ? ` · Pedido mínimo ${money(business.deliveryMin, cur)}` : ''}.
                          </span>
                        </p>
                      )}
                      <div>
                        <label htmlFor="co-address" className="mb-1.5 block text-sm font-extrabold">
                          Dirección de entrega <span style={{ color: 'var(--m-accent-strong)' }}>*</span>
                        </label>
                        <input
                          id="co-address"
                          className="m-input"
                          value={customerAddress}
                          onChange={(e) => setCustomerAddress(e.target.value)}
                          placeholder="Calle, número, entre calles, referencia…"
                          autoComplete="street-address"
                          maxLength={240}
                          data-testid="checkout-address"
                        />
                      </div>
                      {deliveryBelowMin && (
                        <p className="text-xs font-bold" style={{ color: 'var(--m-accent-strong)' }} role="alert">
                          El pedido mínimo para {selectedZone ? `la zona ${selectedZone.name}` : 'delivery'} es {money(deliveryMin, cur)}. Agrega un poco más para continuar.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Pedido programado (Premium) */}
                {features.scheduled && (
                  <div>
                    <label htmlFor="co-scheduled" className="mb-1.5 flex items-center gap-1.5 text-sm font-extrabold">
                      <CalendarClock className="h-4 w-4" aria-hidden /> Programar pedido (opcional)
                    </label>
                    <input
                      id="co-scheduled"
                      type="datetime-local"
                      className="m-input"
                      value={scheduledFor}
                      min={minScheduled || undefined}
                      onChange={(e) => setScheduledFor(e.target.value)}
                      data-testid="checkout-scheduled"
                    />
                    <p className="m-muted mt-1 text-xs">Si lo dejas vacío, preparamos tu pedido en cuanto lo recibamos. Mínimo 10 minutos de margen.</p>
                  </div>
                )}

                {/* Datos del cliente */}
                <div>
                  <h3 className="mb-2 text-sm font-extrabold uppercase tracking-wide">Tus datos</h3>
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="co-name" className="mb-1.5 block text-sm font-extrabold">
                        Nombre <span style={{ color: 'var(--m-accent-strong)' }}>*</span>
                      </label>
                      <input
                        id="co-name"
                        className="m-input"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="¿Cómo te llamas?"
                        autoComplete="name"
                        maxLength={80}
                        data-testid="checkout-name"
                      />
                    </div>
                    <div>
                      <label htmlFor="co-phone" className="mb-1.5 block text-sm font-extrabold">
                        Teléfono / WhatsApp <span style={{ color: 'var(--m-accent-strong)' }}>*</span>
                      </label>
                      <input
                        id="co-phone"
                        className="m-input"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="Para confirmarte el pedido"
                        inputMode="tel"
                        autoComplete="tel"
                        maxLength={30}
                        data-testid="checkout-phone"
                      />
                    </div>
                    <div>
                      <label htmlFor="co-notes" className="mb-1.5 block text-sm font-extrabold">
                        Nota general <span className="m-muted font-semibold">(opcional)</span>
                      </label>
                      <textarea
                        id="co-notes"
                        className="m-input min-h-[68px]"
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="Ej. tocar el timbre, enviar cubiertos…"
                        maxLength={500}
                        rows={2}
                        data-testid="checkout-notes"
                      />
                    </div>
                  </div>
                </div>

                {/* Cupón */}
                {features.coupons && (
                  <div>
                    <label htmlFor="co-coupon" className="mb-1.5 flex items-center gap-1.5 text-sm font-extrabold">
                      <TicketPercent className="h-4 w-4" aria-hidden /> Cupón de descuento
                    </label>
                    {coupon ? (
                      <div className="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5" style={{ borderColor: 'var(--m-accent)', backgroundColor: 'var(--m-accent-soft)' }}>
                        <span className="flex items-center gap-2 text-sm font-extrabold" style={{ color: 'var(--m-accent-strong)' }}>
                          <Check className="h-4 w-4" aria-hidden /> {coupon.code} aplicado
                        </span>
                        <button type="button" onClick={removeCoupon} className="text-xs font-bold underline" data-testid="remove-coupon">
                          Quitar
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          id="co-coupon"
                          className="m-input font-mono uppercase"
                          value={couponInput}
                          onChange={(e) => {
                            setCouponInput(e.target.value.toUpperCase());
                            setCouponError(null);
                          }}
                          placeholder="Ej. BIENVENIDO"
                          maxLength={20}
                          data-testid="checkout-coupon"
                        />
                        <button type="button" className="m-btn-outline shrink-0" onClick={() => applyCoupon()} disabled={couponLoading} data-testid="apply-coupon">
                          {couponLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : 'Aplicar'}
                        </button>
                      </div>
                    )}
                    {couponError && (
                      <p className="mt-1.5 text-xs font-semibold" style={{ color: 'var(--m-accent-strong)' }} role="alert">
                        {couponError}
                      </p>
                    )}
                  </div>
                )}

                {/* Método de pago */}
                {paymentMethods.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-sm font-extrabold uppercase tracking-wide">Método de pago</h3>
                    <div className="space-y-2">
                      {paymentMethods.map((pm) => {
                        const selected = paymentMethod === pm.method_type;
                        const labels: Record<string, string> = {
                          cash: 'Efectivo',
                          transfermovil: 'Transfermóvil',
                          enzona: 'EnZona',
                          paypal: 'PayPal',
                          stripe: 'Tarjeta (Stripe)',
                          mercadopago: 'MercadoPago',
                          custom: 'Otro método',
                        };
                        const discount = Number(pm.discount_percent) || 0;
                        return (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() => { setPaymentMethod(pm.method_type); setCheckoutError(null); }}
                            className={cn('flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-sm transition-colors', selected && 'ring-2')}
                            style={selected ? { borderColor: 'var(--m-accent)', backgroundColor: 'var(--m-accent-soft)', color: 'var(--m-accent-strong)' } : { borderColor: 'var(--m-border)' }}
                            data-testid={`payment-method-${pm.method_type}`}
                          >
                            <span className="font-extrabold">{labels[pm.method_type] || pm.method_type}</span>
                            {discount > 0 && <span className="text-xs font-bold">-{discount}%</span>}
                          </button>
                        );
                      })}
                    </div>
                    {paymentMethod && (paymentMethod === 'transfermovil' || paymentMethod === 'enzona') && (
                      <div className="mt-2 rounded-xl border p-3 text-xs" style={{ borderColor: 'var(--m-border)', backgroundColor: 'var(--m-surface-2)' }}>
                        {isDemo && <p className="mb-1 font-bold" style={{ color: 'var(--m-accent-strong)' }}>⚠️ Menú demo — en un menú real aquí verías los datos reales del negocio.</p>}
                        {paymentMethod === 'transfermovil' && (
                          <p className="m-muted">
                            Transfiere al número <strong>{String(paymentMethods.find((m) => m.method_type === 'transfermovil')?.account_info?.phone || '')}</strong>
                            {paymentMethods.find((m) => m.method_type === 'transfermovil')?.account_info?.name ? ` (${String(paymentMethods.find((m) => m.method_type === 'transfermovil')?.account_info?.name)})` : ''}.
                            El negocio confirmará tu pago.
                          </p>
                        )}
                        {paymentMethod === 'enzona' && (
                          <p className="m-muted">
                            Transfiere a la cuenta <strong>{String(paymentMethods.find((m) => m.method_type === 'enzona')?.account_info?.account_number || '')}</strong>
                            {paymentMethods.find((m) => m.method_type === 'enzona')?.account_info?.name ? ` (${String(paymentMethods.find((m) => m.method_type === 'enzona')?.account_info?.name)})` : ''}.
                            El negocio confirmará tu pago.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Propina */}
                {tipSettings?.enabled && (
                  <div>
                    <h3 className="mb-2 text-sm font-extrabold uppercase tracking-wide">{tipSettings.label || '¿Deseas dejar propina?'}</h3>
                    <div className="flex flex-wrap gap-2">
                      {(tipSettings.options || [0, 5, 10, 15, 20]).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => { setTipPercent(opt); setTipCustom(''); }}
                          className={cn('rounded-full border px-4 py-2 text-sm font-bold transition-colors', tipPercent === opt && 'ring-2')}
                          style={tipPercent === opt ? { borderColor: 'var(--m-accent)', backgroundColor: 'var(--m-accent-soft)', color: 'var(--m-accent-strong)' } : { borderColor: 'var(--m-border)' }}
                          data-testid={`tip-${opt}`}
                        >
                          {opt === 0 ? 'Sin propina' : `${opt}%`}
                        </button>
                      ))}
                      {tipSettings.custom_allowed && (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={tipCustom}
                            onChange={(e) => { setTipCustom(e.target.value); const v = Number(e.target.value); if (v >= 0 && v <= 100) setTipPercent(v); }}
                            placeholder="%"
                            className="m-input w-16 text-center text-sm"
                            data-testid="tip-custom"
                          />
                          <span className="text-xs font-bold">%</span>
                        </div>
                      )}
                    </div>
                    {tipPercent > 0 && (
                      <p className="m-muted mt-1.5 text-xs">
                        Propina ({tipPercent}%): {money(tipAmount, cur)}
                      </p>
                    )}
                  </div>
                )}

                {/* Resumen */}
                <div className="rounded-2xl border p-4" style={{ borderColor: 'var(--m-border)', backgroundColor: 'var(--m-surface-2)' }}>
                  <dl className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <dt className="m-muted">Subtotal</dt>
                      <dd className="font-bold">{money(subtotal, cur)}</dd>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between" style={{ color: 'var(--m-accent-strong)' }} data-testid="summary-discount">
                        <dt>Descuento{coupon ? ` (${coupon.code})` : ''}</dt>
                        <dd className="font-bold">-{money(discount, cur)}</dd>
                      </div>
                    )}
                    {paymentDiscount > 0 && (
                      <div className="flex justify-between" style={{ color: 'var(--m-accent-strong)' }} data-testid="summary-payment-discount">
                        <dt>Descuento por pago ({paymentDiscountPercent}%)</dt>
                        <dd className="font-bold">-{money(paymentDiscount, cur)}</dd>
                      </div>
                    )}
                    {tipAmount > 0 && (
                      <div className="flex justify-between" data-testid="summary-tip">
                        <dt className="m-muted">Propina ({tipPercent}%)</dt>
                        <dd className="font-bold">+{money(tipAmount, cur)}</dd>
                      </div>
                    )}
                    {fulfillment === 'delivery' && (
                      <div className="flex justify-between">
                        <dt className="m-muted">Envío</dt>
                        <dd className="font-bold">{deliveryCost > 0 ? money(deliveryCost, cur) : 'Gratis'}</dd>
                      </div>
                    )}
                    <div className="flex justify-between border-t pt-2 text-lg font-black" style={{ borderColor: 'var(--m-border)' }}>
                      <dt>Total</dt>
                      <dd data-testid="summary-total">{money(total, cur)}</dd>
                    </div>
                  </dl>
                  {secondary(total) && <p className="m-muted mt-1 text-right text-xs">{secondary(total)}</p>}
                </div>
              </div>

              {/* Footer checkout */}
              <div className="border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))]" style={{ borderColor: 'var(--m-border)', backgroundColor: 'var(--m-surface)' }}>
                {checkoutError && (
                  <p className="mb-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold" style={{ backgroundColor: 'var(--m-accent-soft)', color: 'var(--m-accent-strong)' }} role="alert" data-testid="checkout-error">
                    {checkoutError}
                  </p>
                )}
                {!business.isOpen && (
                  <p className="mb-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold" style={{ backgroundColor: 'var(--m-accent-soft)', color: 'var(--m-accent-strong)' }} role="status">
                    Estamos cerrados. Podrás enviar tu pedido cuando abramos.
                  </p>
                )}
                <button
                  type="submit"
                  className="m-btn w-full px-5 py-3.5 text-[15px]"
                  disabled={submitting || !business.isOpen || deliveryBelowMin || missingZone}
                  data-testid="checkout-submit"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <MessageCircle className="h-5 w-5" aria-hidden />}
                  {submitting ? 'Guardando tu pedido…' : `Enviar pedido por WhatsApp · ${money(total, cur)}`}
                </button>
                <p className="m-muted mt-2 text-center text-[11px] leading-relaxed">
                  Guardamos tu pedido y abrimos WhatsApp con el mensaje listo para enviar al negocio.
                </p>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* PEDIDO CONFIRMADO */}
      {success && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Pedido guardado" data-testid="order-success">
          <button type="button" className="absolute inset-0 bg-black/65" aria-label="Cerrar" onClick={() => setSuccess(null)} />
          <div className="relative z-10 w-full max-w-md rounded-3xl border p-6 text-center shadow-2xl sm:p-7" style={{ backgroundColor: 'var(--m-surface)', borderColor: 'var(--m-border)', color: 'var(--m-text)' }}>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full" style={{ backgroundColor: 'var(--m-accent-soft)', color: 'var(--m-accent-strong)' }}>
              <CheckCircle2 className="h-8 w-8" aria-hidden />
            </span>
            <h2 className="mt-4 text-3xl font-semibold leading-tight">¡Pedido guardado!</h2>
            <p className="m-muted mt-2 text-sm leading-relaxed">
              Tu pedido <strong style={{ color: 'var(--m-text)' }}>#{success.shortId}</strong> por{' '}
              <strong style={{ color: 'var(--m-text)' }}>{money(success.total, success.currency)}</strong> ya está registrado. Ahora envía el mensaje por WhatsApp para que {business.name} lo confirme.
            </p>
            {success.whatsappUrl ? (
              <a
                href={success.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="m-btn mt-5 w-full px-5 py-3.5 text-[15px]"
                onClick={trackWhatsAppClick}
                data-testid="whatsapp-link"
              >
                <MessageCircle className="h-5 w-5" aria-hidden /> Abrir WhatsApp y enviar mi pedido
              </a>
            ) : (
              <p className="mt-5 rounded-xl px-3.5 py-3 text-sm font-semibold" style={{ backgroundColor: 'var(--m-accent-soft)', color: 'var(--m-accent-strong)' }}>
                El negocio no tiene un WhatsApp configurado. Tu pedido quedó guardado; contáctalo por teléfono para confirmarlo.
              </p>
            )}
            <button type="button" className="m-btn-outline mt-3 w-full" onClick={() => setSuccess(null)} data-testid="success-close">
              Seguir viendo el menú
            </button>
            <p className="m-muted mt-3 text-[11px] leading-relaxed">
              ¿No se abrió WhatsApp? Toca de nuevo el botón o escríbele al negocio indicando el pedido #{success.shortId}.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// Tarjeta de producto
// ============================================================

function ProductCard({
  product: p,
  currency,
  secondary,
  open,
  onOpen,
  onQuickAdd,
}: {
  product: Product;
  currency: string;
  secondary: (value: number) => string | null;
  open: boolean;
  onOpen: () => void;
  onQuickAdd: () => void;
}) {
  const soldOut = isSoldOut(p);
  const simple = isSimpleProduct(p);
  const price = p.variants.length ? Math.min(...p.variants.map((v) => v.price)) : p.price;
  const sec = secondary(price);
  const lowStock = p.stock !== null && p.stock !== undefined && p.stock > 0 && p.stock <= 5;

  return (
    <article className="m-card flex gap-3.5 p-3.5" data-testid={`product-${p.id}`}>
      <button
        type="button"
        onClick={onOpen}
        className="relative h-[96px] w-[96px] shrink-0 overflow-hidden rounded-xl sm:h-[108px] sm:w-[108px]"
        style={{ backgroundColor: 'var(--m-surface-2)' }}
        aria-label={`Ver detalles de ${p.name}`}
      >
        {p.image_url ? (
          <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <span className="grid h-full w-full place-items-center text-3xl font-black opacity-30">{p.name.charAt(0)}</span>
        )}
        {p.old_price !== null && p.old_price > p.price && (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-extrabold text-white">
            Oferta
          </span>
        )}
        {soldOut && (
          <span className="absolute inset-0 grid place-items-center bg-black/60 text-[11px] font-extrabold uppercase tracking-wide text-white">
            Agotado
          </span>
        )}
      </button>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-1.5">
          {p.badge && <span className="m-badge">{p.badge}</span>}
          {p.featured && (
            <span className="m-badge-outline">
              <Star className="h-3 w-3" aria-hidden /> Destacado
            </span>
          )}
          {lowStock && !soldOut && (
            <span className="text-[11px] font-extrabold" style={{ color: 'var(--m-accent-strong)' }}>
              Quedan {p.stock}
            </span>
          )}
        </div>
        <button type="button" onClick={onOpen} className="mt-1 block w-full text-left">
          <h3 className="text-[17px] font-extrabold leading-snug">{p.name}</h3>
        </button>
        {p.description && <p className="m-muted mt-1 line-clamp-2 text-[13px] leading-relaxed">{p.description}</p>}

        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2.5">
          <div className="min-w-0">
            <p className="text-[17px] font-black leading-none" style={{ color: 'var(--m-accent-strong)' }}>
              {p.variants.length > 0 && <span className="mr-1 text-[11px] font-bold opacity-80">Desde</span>}
              {money(price, currency)}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {p.old_price !== null && p.old_price > p.price && (
                <span className="m-muted text-xs line-through">{money(p.old_price, currency)}</span>
              )}
              {sec && <span className="m-muted text-[11px]">{sec}</span>}
            </div>
          </div>
          <button
            type="button"
            className="m-btn-soft min-h-[44px] shrink-0 px-4"
            disabled={soldOut || !open}
            onClick={simple ? onQuickAdd : onOpen}
            aria-label={soldOut ? `${p.name} agotado` : simple ? `Agregar ${p.name} al pedido` : `Elegir opciones de ${p.name}`}
            data-testid={`add-product-${p.id}`}
          >
            {soldOut ? (
              'Agotado'
            ) : !open ? (
              'Cerrado'
            ) : simple ? (
              <>
                <Plus className="h-4 w-4" aria-hidden /> Agregar
              </>
            ) : (
              'Elegir'
            )}
          </button>
        </div>
        {p.prep_time && (
          <p className="m-muted mt-2 flex items-center gap-1 text-[11px] font-semibold">
            <Clock className="h-3 w-3" aria-hidden /> {p.prep_time}
          </p>
        )}
      </div>
    </article>
  );
}

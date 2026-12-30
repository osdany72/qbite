'use client';

import * as React from 'react';
import {
  Bell,
  BellOff,
  ChevronRight,
  Download,
  Loader2,
  Phone,
  Printer,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { can } from '@/lib/plans';
import { ORDER_STATUS_LABEL, nextStatus } from '@/lib/orders';
import type { Business, OrderStatus, OrderWithItems, Plan } from '@/lib/types';
import { cn, formatDateTime, money, waLink } from '@/lib/utils';

const STATUS_BADGE: Record<OrderStatus, 'brand' | 'gold' | 'green' | 'neutral' | 'red'> = {
  pending: 'brand',
  paid: 'gold',
  preparing: 'gold',
  ready: 'green',
  cancelled: 'red',
};

const SHORT_ID = (id: string) => id.replace(/-/g, '').slice(0, 6).toUpperCase();

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

/** Imprime un ticket térmico de 80 mm en un iframe oculto (no imprime el resto del panel). */
function printTicket(order: OrderWithItems, business: Business) {
  const rows = order.items
    .map((it) => {
      const extras = [
        ...(it.options ?? []).map((o) => `${o.name}${o.price ? ` (+${money(o.price, order.currency)})` : ''}`),
        ...(it.extras ?? []).map((e) => `+ ${e.name}${e.price ? ` (+${money(e.price, order.currency)})` : ''}`),
      ];
      return `
        <tr><td colspan="3"><strong>${it.quantity}x ${escapeHtml(it.product_name)}</strong></td></tr>
        ${extras.map((e) => `<tr><td></td><td colspan="2" style="padding-left:8px">${escapeHtml(e)}</td></tr>`).join('')}
        ${it.notes ? `<tr><td></td><td colspan="2" style="padding-left:8px">Nota: ${escapeHtml(it.notes)}</td></tr>` : ''}
        <tr><td></td><td style="text-align:right">${money(it.unit_price, order.currency)} x ${it.quantity}</td><td style="text-align:right">${money(it.subtotal, order.currency)}</td></tr>`;
    })
    .join('');

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Pedido #${SHORT_ID(order.id)}</title>
  <style>
    @page { size: 80mm auto; margin: 2mm; }
    * { box-sizing: border-box; }
    body { width: 72mm; margin: 0; padding: 2mm 1mm; font-family: 'Courier New', monospace; font-size: 12px; line-height: 1.4; color: #000; }
    .center { text-align: center; }
    .line { border-top: 1px dashed #000; margin: 6px 0; }
    table { width: 100%; border-collapse: collapse; }
    td { vertical-align: top; padding: 1px 0; }
    h1 { font-size: 15px; margin: 0 0 2px; }
    .big { font-size: 15px; font-weight: bold; }
  </style></head><body>
    <div class="center"><h1>${escapeHtml(business.name)}</h1>
    ${business.address ? `<div>${escapeHtml(business.address)}</div>` : ''}
    ${business.phone ? `<div>${escapeHtml(business.phone)}</div>` : ''}</div>
    <div class="line"></div>
    <div><strong>PEDIDO #${SHORT_ID(order.id)}</strong> · ${escapeHtml(ORDER_STATUS_LABEL[order.status] ?? order.status)}</div>
    <div>${escapeHtml(formatDateTime(order.created_at, { timeZone: business.timezone }))}</div>
    ${order.scheduled_for ? `<div><strong>PROGRAMADO:</strong> ${escapeHtml(formatDateTime(order.scheduled_for, { timeZone: business.timezone }))}</div>` : ''}
    <div class="line"></div>
    <div><strong>Cliente:</strong> ${escapeHtml(order.customer_name)}</div>
    <div><strong>Tel:</strong> ${escapeHtml(order.customer_phone)}</div>
    <div><strong>Entrega:</strong> ${order.customer_address ? 'Delivery' : 'Recogida en el local'}</div>
    ${order.customer_address ? `<div>${escapeHtml(order.customer_address)}</div>` : ''}
    <div class="line"></div>
    <table>${rows}</table>
    <div class="line"></div>
    <table>
      <tr><td>Subtotal</td><td style="text-align:right">${money(order.subtotal, order.currency)}</td></tr>
      ${order.discount > 0 ? `<tr><td>Descuento</td><td style="text-align:right">-${money(order.discount, order.currency)}</td></tr>` : ''}
      ${order.delivery_cost > 0 ? `<tr><td>Envío</td><td style="text-align:right">${money(order.delivery_cost, order.currency)}</td></tr>` : ''}
      ${order.payment_discount > 0 ? `<tr><td>Desc. pago</td><td style="text-align:right">-${money(order.payment_discount, order.currency)}</td></tr>` : ''}
       ${order.tip_amount > 0 ? `<tr><td>Propina (${order.tip_percent}%)</td><td style="text-align:right">+${money(order.tip_amount, order.currency)}</td></tr>` : ''}
       ${order.payment_method ? `<tr><td>Pago</td><td style="text-align:right">${escapeHtml(order.payment_method)}</td></tr>` : ''}
       <tr><td class="big">TOTAL</td><td class="big" style="text-align:right">${money(order.total, order.currency)}</td></tr>
    </table>
    ${order.notes ? `<div class="line"></div><div><strong>Nota:</strong> ${escapeHtml(order.notes)}</div>` : ''}
    <div class="line"></div>
    <div class="center">Gracias por su compra</div>
    <script>window.onload = function(){ window.focus(); window.print(); };</script>
  </body></html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    toast.error('No se pudo abrir la impresión.');
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => iframe.remove(), 60000);
}

function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    [880, 1175, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + i * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.25, now + i * 0.22 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.22 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.22);
      osc.stop(now + i * 0.22 + 0.22);
    });
    setTimeout(() => void ctx.close(), 1500);
  } catch {
    // sonido no disponible
  }
}

const FILTERS: Array<{ key: 'all' | 'active' | 'done' | 'cancelled'; label: string }> = [
  { key: 'all', label: 'Todos' },
  { key: 'active', label: 'Por atender' },
  { key: 'done', label: 'Listos' },
  { key: 'cancelled', label: 'Cancelados' },
];

export function OrdersClient({
  plan,
  business,
  initialOrders,
}: {
  plan: Plan;
  business: Business;
  initialOrders: OrderWithItems[];
}) {
  const [orders, setOrders] = React.useState(initialOrders);
  const [loading, setLoading] = React.useState(false);
  const [filter, setFilter] = React.useState<'all' | 'active' | 'done' | 'cancelled'>('all');
  const [selected, setSelected] = React.useState<OrderWithItems | null>(null);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [soundOn, setSoundOn] = React.useState(false);
  const [pushOn, setPushOn] = React.useState(false);
  const knownIds = React.useRef<Set<string>>(new Set(initialOrders.map((o) => o.id)));
  const firstLoad = React.useRef(true);
  const soundRef = React.useRef(soundOn);
  const pushRef = React.useRef(pushOn);
  soundRef.current = soundOn;
  pushRef.current = pushOn;

  const premium = plan === 'premium';
  const canPush = can('push_sound', plan);
  const canPrint = can('thermal_print', plan);
  const canExport = can('csv_export', plan);
  // Fechas en la zona horaria del negocio: evita diferencias servidor/cliente en la hidratación.
  const tz = business.timezone || undefined;
  const fmtDateTime = (iso: string) => formatDateTime(iso, tz ? { timeZone: tz } : undefined);

  React.useEffect(() => {
    try {
      setSoundOn(localStorage.getItem('qbite_sound') !== 'off');
      if (localStorage.getItem('qbite_push') === 'on' && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        setPushOn(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const load = React.useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/orders', { cache: 'no-store' });
      if (!res.ok) {
        if (!silent) toast.error('No se pudieron cargar los pedidos.');
        return;
      }
      const data = (await res.json()) as { ok: boolean; orders?: OrderWithItems[] };
      if (!data.ok || !data.orders) return;
      const incoming = data.orders;
      if (!firstLoad.current) {
        const fresh = incoming.filter((o) => !knownIds.current.has(o.id));
        if (fresh.length > 0) {
          const latest = fresh[0];
          toast.success(`Nuevo pedido de ${latest.customer_name} · ${money(latest.total, latest.currency)}`, {
            description: `Pedido #${SHORT_ID(latest.id)}`,
          });
          if (soundRef.current) chime();
          if (pushRef.current && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              new Notification(`Nuevo pedido #${SHORT_ID(latest.id)}`, {
                body: `${latest.customer_name} · ${money(latest.total, latest.currency)}`,
                icon: '/icons/icon-192.png',
              });
            } catch {
              // algunos navegadores exigen service worker
            }
          }
        }
      }
      firstLoad.current = false;
      incoming.forEach((o) => knownIds.current.add(o.id));
      setOrders(incoming);
      setSelected((prev) => (prev ? incoming.find((o) => o.id === prev.id) ?? prev : null));
    } catch {
      if (!silent) toast.error('Error de conexión al cargar pedidos.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!premium) return;
    const id = window.setInterval(() => void load(true), 15000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load(true);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load, premium]);

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    try {
      localStorage.setItem('qbite_sound', next ? 'on' : 'off');
    } catch {
      // ignore
    }
    if (next) chime();
    toast.success(next ? 'Aviso con sonido activado' : 'Aviso con sonido desactivado');
  }

  async function togglePush() {
    if (!canPush) return;
    if (pushOn) {
      setPushOn(false);
      try {
        localStorage.setItem('qbite_push', 'off');
      } catch {
        // ignore
      }
      toast.success('Notificaciones desactivadas');
      return;
    }
    if (typeof Notification === 'undefined') {
      toast.error('Este navegador no permite notificaciones.');
      return;
    }
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm !== 'granted') {
      toast.error('Permiso de notificaciones denegado. Actívalo en los ajustes del navegador.');
      return;
    }
    setPushOn(true);
    try {
      localStorage.setItem('qbite_push', 'on');
    } catch {
      // ignore
    }
    toast.success('Notificaciones activadas mientras el panel esté abierto');
  }

  async function changeStatus(order: OrderWithItems, status: OrderStatus) {
    if (order.status === status) return;
    setUpdatingId(order.id);
    const previous = orders;
    setOrders((list) => list.map((o) => (o.id === order.id ? { ...o, status } : o)));
    setSelected((prev) => (prev && prev.id === order.id ? { ...prev, status } : prev));
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('patch failed');
      toast.success(`Pedido #${SHORT_ID(order.id)}: ${ORDER_STATUS_LABEL[status]}`);
    } catch {
      setOrders(previous);
      setSelected((prev) => (prev && prev.id === order.id ? { ...prev, status: order.status } : prev));
      toast.error('No se pudo actualizar el estado. Inténtalo de nuevo.');
    } finally {
      setUpdatingId(null);
    }
  }

  const filtered = orders.filter((o) => {
    if (filter === 'all') return true;
    if (filter === 'active') return o.status === 'pending' || o.status === 'paid' || o.status === 'preparing';
    if (filter === 'done') return o.status === 'ready';
    return o.status === 'cancelled';
  });
  const newCount = orders.filter((o) => o.status === 'pending').length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="section-label">Pedidos</p>
          <h1 className="mt-1 flex items-center gap-3 font-display text-3xl tracking-tight text-ink sm:text-4xl">
            Pedidos
            {newCount > 0 && (
              <span className="rounded-full bg-brand px-2.5 py-1 font-sans text-xs font-extrabold text-brand-fg" data-testid="new-orders-count">
                {newCount} nuevo{newCount === 1 ? '' : 's'}
              </span>
            )}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {premium
              ? 'Los pedidos nuevos aparecen solos cada 15 segundos, sin recargar la página.'
              : 'Historial de los últimos 90 días de tu plan Normal.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {premium && (
            <>
              <Button variant="secondary" size="sm" onClick={toggleSound} aria-pressed={soundOn} data-testid="toggle-sound">
                {soundOn ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}
                Sonido {soundOn ? 'activado' : 'desactivado'}
              </Button>
              <Button variant="secondary" size="sm" onClick={togglePush} aria-pressed={pushOn} data-testid="toggle-push">
                {pushOn ? <Bell className="h-4 w-4" aria-hidden /> : <BellOff className="h-4 w-4" aria-hidden />}
                Notificaciones {pushOn ? 'activadas' : 'desactivadas'}
              </Button>
            </>
          )}
          {canExport && (
            <Link href="/api/orders/export" className="btn-secondary btn-sm" data-testid="export-csv">
              <Download className="h-4 w-4" aria-hidden /> Exportar CSV
            </Link>
          )}
          <Button variant="primary" size="sm" onClick={() => void load()} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <RefreshCw className="h-4 w-4" aria-hidden />}
            Actualizar
          </Button>
        </div>
      </div>

      {!canPush && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3 text-sm">
          <p className="text-ink-2">
            <strong className="text-ink">Avisos con sonido, notificaciones e impresión térmica</strong> están disponibles en Premium.
          </p>
          <a href="/dashboard/plan" className="btn-primary btn-sm">
            Conocer Premium
          </a>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-card p-1" role="tablist" aria-label="Filtrar pedidos">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                'min-h-[38px] rounded-full px-4 text-[13px] font-bold transition-colors',
                filter === f.key ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">{filtered.length} pedido{filtered.length === 1 ? '' : 's'}</p>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card p-10 text-center">
          <p className="font-display text-2xl text-ink">{orders.length === 0 ? 'Aún no tienes pedidos' : 'Nada por aquí'}</p>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted">
            {orders.length === 0
              ? 'Cuando un cliente haga un pedido desde tu menú, aparecerá aquí al instante y te llegará por WhatsApp.'
              : 'No hay pedidos con este filtro. Prueba con otro estado.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((o) => {
            const next = nextStatus(o.status);
            const canAdvance = next !== o.status && (next === 'preparing' || next === 'ready');
            return (
              <article key={o.id} className="rounded-2xl border border-line bg-card p-4" data-testid={`order-card-${o.id}`} data-status={o.status}>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <button type="button" onClick={() => setSelected(o)} className="min-w-0 flex-1 text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-muted">#{SHORT_ID(o.id)}</span>
                      <Badge variant={STATUS_BADGE[o.status]}>{ORDER_STATUS_LABEL[o.status] ?? o.status}</Badge>
                      {o.scheduled_for && <Badge variant="outline">Programado</Badge>}
                      <span className="text-xs text-muted" suppressHydrationWarning>
                        {fmtDateTime(o.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-base font-extrabold text-ink">{o.customer_name}</p>
                    <p className="mt-0.5 line-clamp-1 text-sm text-ink-2">
                      {o.items.map((it) => `${it.quantity}x ${it.product_name}`).join(' · ')}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {o.customer_address ? `Delivery · ${o.customer_address}` : 'Recogida en el local'} · {o.customer_phone}
                    </p>
                  </button>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <span className="mr-1 font-display text-2xl text-ink">{money(o.total, o.currency)}</span>
                    <Button variant="secondary" size="sm" onClick={() => setSelected(o)}>
                      Ver detalle <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                    </Button>
                    {canAdvance && (
                      <Button
                        size="sm"
                        onClick={() => void changeStatus(o, next as OrderStatus)}
                        disabled={updatingId === o.id}
                        data-testid={`advance-${o.id}`}
                      >
                        {updatingId === o.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                        {next === 'preparing' ? 'A preparar' : 'Marcar listo'}
                      </Button>
                    )}
                    {canPrint && (
                      <Button variant="ghost" size="icon-sm" onClick={() => printTicket(o, business)} aria-label={`Imprimir ticket del pedido ${SHORT_ID(o.id)}`} title="Imprimir ticket">
                        <Printer className="h-4 w-4" aria-hidden />
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detalle del pedido */}
      <Dialog open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        {selected && (
          <DialogContent
            title={`Pedido #${SHORT_ID(selected.id)}`}
            description={`${fmtDateTime(selected.created_at)} · ${ORDER_STATUS_LABEL[selected.status]}`}
            className="max-w-xl"
          >
            <div className="space-y-5 p-5" data-testid="order-detail">
              {/* Estado */}
              <div>
                <p className="label">Estado del pedido</p>
                <div className="flex flex-wrap gap-1.5">
                  {(['pending', 'paid', 'preparing', 'ready', 'cancelled'] as OrderStatus[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={updatingId === selected.id}
                      onClick={() => void changeStatus(selected, s)}
                      className={cn(
                        'min-h-[40px] rounded-full border px-3.5 text-xs font-extrabold transition-colors disabled:opacity-60',
                        selected.status === s
                          ? s === 'cancelled'
                            ? 'border-red-600 bg-red-600 text-white'
                            : 'border-ink bg-ink text-paper'
                          : 'border-line bg-paper text-ink-2 hover:bg-sand'
                      )}
                      data-testid={`status-${s}`}
                    >
                      {ORDER_STATUS_LABEL[s]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cliente */}
              <div className="rounded-2xl border border-line bg-paper p-4 text-sm">
                <div className="grid gap-2 sm:grid-cols-2">
                  <p>
                    <span className="block text-[11px] font-extrabold uppercase tracking-wide text-muted">Cliente</span>
                    <span className="font-bold text-ink">{selected.customer_name}</span>
                  </p>
                  <p>
                    <span className="block text-[11px] font-extrabold uppercase tracking-wide text-muted">Teléfono</span>
                    <span className="font-bold text-ink">{selected.customer_phone}</span>
                  </p>
                  <p className="sm:col-span-2">
                    <span className="block text-[11px] font-extrabold uppercase tracking-wide text-muted">Entrega</span>
                    <span className="font-bold text-ink">
                      {selected.customer_address ? `Delivery — ${selected.customer_address}` : 'Recoger en el local'}
                    </span>
                  </p>
                  {selected.scheduled_for && (
                    <p className="sm:col-span-2">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wide text-muted">Programado para</span>
                      <span className="font-bold text-ink">{fmtDateTime(selected.scheduled_for)}</span>
                    </p>
                  )}
                  {selected.notes && (
                    <p className="sm:col-span-2">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wide text-muted">Nota del cliente</span>
                      <span className="text-ink-2">{selected.notes}</span>
                    </p>
                  )}
                  {selected.payment_method && (
                    <p className="sm:col-span-2">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wide text-muted">Método de pago</span>
                      <span className="font-bold text-ink">{selected.payment_method}</span>
                      {selected.payment_discount > 0 && <span className="ml-2 text-xs text-muted">(descuento {money(selected.payment_discount, selected.currency)})</span>}
                    </p>
                  )}
                  {selected.tip_amount > 0 && (
                    <p className="sm:col-span-2">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wide text-muted">Propina ({selected.tip_percent}%)</span>
                      <span className="font-bold text-ink">{money(selected.tip_amount, selected.currency)}</span>
                    </p>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={waLink(normalizePhone(selected.customer_phone), `Hola ${selected.customer_name}, te escribo sobre tu pedido #${SHORT_ID(selected.id)}.`)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary btn-sm"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden /> Escribir al cliente
                  </a>
                </div>
              </div>

              {/* Productos */}
              <div>
                <p className="label">Productos</p>
                <ul className="divide-y divide-line rounded-2xl border border-line">
                  {selected.items.map((it) => (
                    <li key={it.id} className="p-3.5 text-sm">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-extrabold text-ink">
                          {it.quantity}x {it.product_name}
                        </p>
                        <p className="shrink-0 font-bold text-ink">{money(it.subtotal, selected.currency)}</p>
                      </div>
                      {(it.options ?? []).map((o, i) => (
                        <p key={`o-${i}`} className="mt-0.5 text-xs text-muted">
                          {o.name}
                          {o.price ? ` (+${money(o.price, selected.currency)})` : ''}
                        </p>
                      ))}
                      {(it.extras ?? []).map((e, i) => (
                        <p key={`e-${i}`} className="mt-0.5 text-xs text-muted">
                          Extra: {e.name}
                          {e.price ? ` (+${money(e.price, selected.currency)})` : ''}
                        </p>
                      ))}
                      {it.notes && <p className="mt-1 rounded-lg bg-sand px-2 py-1 text-xs text-ink-2">Nota: {it.notes}</p>}
                    </li>
                  ))}
                </ul>
                <dl className="mt-3 space-y-1 text-sm">
                  <div className="flex justify-between text-ink-2">
                    <dt>Subtotal</dt>
                    <dd>{money(selected.subtotal, selected.currency)}</dd>
                  </div>
                  {selected.discount > 0 && (
                    <div className="flex justify-between text-green-dark">
                      <dt>Descuento</dt>
                      <dd>-{money(selected.discount, selected.currency)}</dd>
                    </div>
                  )}
                  {selected.delivery_cost > 0 && (
                    <div className="flex justify-between text-ink-2">
                      <dt>Envío</dt>
                      <dd>{money(selected.delivery_cost, selected.currency)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-line pt-2 text-base font-extrabold text-ink">
                    <dt>Total</dt>
                    <dd>{money(selected.total, selected.currency)}</dd>
                  </div>
                </dl>
              </div>

              {/* Acciones */}
              <div className="flex flex-wrap gap-2">
                <Button
                  data-testid="advance-detail"
                  onClick={() => {
                    const next = nextStatus(selected.status);
                    if (next === 'preparing' || next === 'ready') void changeStatus(selected, next as OrderStatus);
                  }}
                  disabled={updatingId === selected.id || !['pending', 'preparing'].includes(selected.status)}
                >
                  {selected.status === 'pending' ? 'Empezar a preparar' : selected.status === 'preparing' ? 'Marcar como listo' : 'Sin acciones pendientes'}
                </Button>
                {canPrint && (
                  <Button variant="secondary" onClick={() => printTicket(selected, business)}>
                    <Printer className="h-4 w-4" aria-hidden /> Imprimir ticket
                  </Button>
                )}
                {selected.status !== 'cancelled' && (
                  <Button variant="danger" onClick={() => void changeStatus(selected, 'cancelled')} disabled={updatingId === selected.id}>
                    Cancelar pedido
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function normalizePhone(phone: string) {
  return phone.replace(/[^\d]/g, '');
}

import type { AnalyticsEvent, OrderWithItems } from './types';

export interface DailyPoint {
  date: string; // YYYY-MM-DD
  label: string; // dd/mm
  views: number;
  orders: number;
  revenue: number;
}

export interface AnalyticsSummary {
  views: number;
  orders: number;
  revenue: number;
  avgTicket: number;
  conversion: number; // % pedidos / visitas
  daily: DailyPoint[];
  topProducts: Array<{ name: string; quantity: number; revenue: number }>;
}

function dayKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Resume eventos de analítica + pedidos de los últimos `days` días.
 * Los ingresos se calculan con pedidos reales (no cancelados), no con eventos.
 */
export function summarizeAnalytics(
  events: AnalyticsEvent[],
  orders: OrderWithItems[],
  days = 14,
  now = new Date()
): AnalyticsSummary {
  const buckets = new Map<string, DailyPoint>();
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    keys.push(key);
    buckets.set(key, {
      date: key,
      label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
      views: 0,
      orders: 0,
      revenue: 0,
    });
  }

  const from = new Date(now);
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - (days - 1));

  let views = 0;
  for (const ev of events) {
    if (ev.event_name !== 'menu_view') continue;
    const d = new Date(ev.created_at);
    if (d.getTime() < from.getTime()) continue;
    const bucket = buckets.get(dayKey(d));
    if (!bucket) continue;
    bucket.views += 1;
    views += 1;
  }

  const topMap = new Map<string, { name: string; quantity: number; revenue: number }>();
  let orderCount = 0;
  let revenue = 0;
  for (const o of orders) {
    if (o.status === 'cancelled') continue;
    const d = new Date(o.created_at);
    if (d.getTime() < from.getTime()) continue;
    orderCount += 1;
    revenue += Number(o.total) || 0;
    const bucket = buckets.get(dayKey(d));
    if (bucket) {
      bucket.orders += 1;
      bucket.revenue += Number(o.total) || 0;
    }
    for (const it of o.items ?? []) {
      const cur = topMap.get(it.product_name) ?? { name: it.product_name, quantity: 0, revenue: 0 };
      cur.quantity += it.quantity;
      cur.revenue += Number(it.subtotal) || 0;
      topMap.set(it.product_name, cur);
    }
  }

  const daily = keys.map((k) => buckets.get(k) as DailyPoint);
  return {
    views,
    orders: orderCount,
    revenue: Math.round(revenue * 100) / 100,
    avgTicket: orderCount ? Math.round((revenue / orderCount) * 100) / 100 : 0,
    conversion: views ? Math.round((orderCount / views) * 1000) / 10 : 0,
    daily,
    topProducts: Array.from(topMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5),
  };
}

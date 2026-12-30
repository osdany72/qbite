import { describe, expect, it } from 'vitest';
import { summarizeAnalytics } from '@/lib/analytics';
import type { AnalyticsEvent, OrderWithItems } from '@/lib/types';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h, 0, 0).toISOString();
const NOW = new Date(2026, 5, 10, 12, 0, 0); // 10 de junio de 2026, hora local

function ev(id: string, name: string, iso: string, businessId = 'biz'): AnalyticsEvent {
  return { id, business_id: businessId, event_name: name, payload: {}, created_at: iso };
}

function order(
  id: string,
  iso: string,
  status: OrderWithItems['status'],
  total: number,
  items: Array<{ name: string; quantity: number; subtotal: number }>
): OrderWithItems {
  return {
    id,
    business_id: 'biz',
    menu_id: 'menu',
    customer_name: 'Cliente',
    customer_phone: '123',
    customer_address: null,
    status,
    subtotal: total,
    discount: 0,
    delivery_cost: 0,
    total,
    currency: 'USD',
    notes: null,
    scheduled_for: null,
    whatsapp_message: null,
    payment_method: null,
    payment_discount: 0,
    tip_amount: 0,
    tip_percent: 0,
    created_at: iso,
    updated_at: iso,
    items: items.map((it, i) => ({
      id: `${id}-i${i}`,
      order_id: id,
      product_id: null,
      product_name: it.name,
      unit_price: it.subtotal / it.quantity,
      quantity: it.quantity,
      notes: null,
      options: [],
      extras: [],
      subtotal: it.subtotal,
    })),
  };
}

describe('summarizeAnalytics', () => {
  const events: AnalyticsEvent[] = [
    ev('e1', 'menu_view', at(2026, 6, 10, 9)),
    ev('e2', 'menu_view', at(2026, 6, 10, 10)),
    ev('e3', 'menu_view', at(2026, 6, 9, 10)),
    ev('e4', 'menu_view', at(2026, 6, 6, 18)),
    ev('e5', 'menu_view', at(2026, 6, 4, 0)), // primer día de la ventana de 7 días
    ev('e6', 'menu_view', at(2026, 6, 3, 23)), // fuera de la ventana
    ev('e7', 'whatsapp_click', at(2026, 6, 10, 10)), // no cuenta como visita
    ev('e8', 'order_created', at(2026, 6, 10, 10)), // no cuenta como visita
  ];

  const orders: OrderWithItems[] = [
    order('o1', at(2026, 6, 10, 10), 'pending', 20, [
      { name: 'Hamburguesa', quantity: 2, subtotal: 14 },
      { name: 'Refresco', quantity: 1, subtotal: 2 },
    ]),
    order('o2', at(2026, 6, 10, 11), 'ready', 10, [{ name: 'Hamburguesa', quantity: 1, subtotal: 7 }]),
    order('o3', at(2026, 6, 9, 11), 'cancelled', 99, [{ name: 'Pizza', quantity: 9, subtotal: 99 }]),
    order('o4', at(2026, 6, 1, 11), 'ready', 50, [{ name: 'Pasta', quantity: 5, subtotal: 50 }]), // fuera de ventana
  ];

  it('resume visitas, pedidos no cancelados, ingresos, ticket y conversión', () => {
    const s = summarizeAnalytics(events, orders, 7, NOW);
    expect(s.views).toBe(5);
    expect(s.orders).toBe(2);
    expect(s.revenue).toBe(30);
    expect(s.avgTicket).toBe(15);
    expect(s.conversion).toBe(40); // 2 / 5
  });

  it('devuelve un punto por día en orden cronológico y asigna los totales al día correcto', () => {
    const s = summarizeAnalytics(events, orders, 7, NOW);
    expect(s.daily).toHaveLength(7);
    expect(s.daily[0].date).toBe('2026-06-04');
    expect(s.daily[6].date).toBe('2026-06-10');
    expect(s.daily[0]).toMatchObject({ label: '04/06', views: 1, orders: 0, revenue: 0 });
    expect(s.daily[2]).toMatchObject({ date: '2026-06-06', views: 1 });
    expect(s.daily[5]).toMatchObject({ date: '2026-06-09', views: 1, orders: 0, revenue: 0 });
    expect(s.daily[6]).toMatchObject({ views: 2, orders: 2, revenue: 30 });
  });

  it('top productos: suma cantidades e ingresos ignorando cancelados y ordena por cantidad', () => {
    const s = summarizeAnalytics(events, orders, 7, NOW);
    expect(s.topProducts).toEqual([
      { name: 'Hamburguesa', quantity: 3, revenue: 21 },
      { name: 'Refresco', quantity: 1, revenue: 2 },
    ]);
  });

  it('sin datos devuelve ceros y evita dividir por cero', () => {
    const s = summarizeAnalytics([], [], 14, NOW);
    expect(s.views).toBe(0);
    expect(s.orders).toBe(0);
    expect(s.revenue).toBe(0);
    expect(s.avgTicket).toBe(0);
    expect(s.conversion).toBe(0);
    expect(s.daily).toHaveLength(14);
    expect(s.topProducts).toEqual([]);
  });

  it('limita el top de productos a 5', () => {
    const many = order(
      'o-many',
      at(2026, 6, 10, 9),
      'pending',
      60,
      Array.from({ length: 7 }, (_, i) => ({ name: `Producto ${i}`, quantity: i + 1, subtotal: (i + 1) * 2 }))
    );
    const s = summarizeAnalytics([], [many], 7, NOW);
    expect(s.topProducts).toHaveLength(5);
    expect(s.topProducts[0]).toEqual({ name: 'Producto 6', quantity: 7, revenue: 14 });
    expect(s.topProducts[4]).toEqual({ name: 'Producto 2', quantity: 3, revenue: 6 });
  });

  it('redondea ingresos y ticket a 2 decimales', () => {
    const os = [
      order('a', at(2026, 6, 10, 9), 'pending', 0.1, []),
      order('b', at(2026, 6, 10, 10), 'pending', 0.2, []),
      order('c', at(2026, 6, 10, 11), 'pending', 0.3, []),
    ];
    const s = summarizeAnalytics([], os, 7, NOW);
    expect(s.revenue).toBe(0.6);
    expect(s.avgTicket).toBe(0.2);
  });
});

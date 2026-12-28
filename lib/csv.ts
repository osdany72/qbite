import type { OrderWithItems } from './types';
import { ORDER_STATUS_LABEL } from './orders';

function esc(value: unknown) {
  const s = value === null || value === undefined ? '' : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

export function buildOrdersCsv(orders: OrderWithItems[]): string {
  const header = [
    'Pedido',
    'Fecha',
    'Cliente',
    'Teléfono',
    'Dirección',
    'Productos',
    'Subtotal',
    'Descuento',
    'Envío',
    'Total',
    'Moneda',
    'Estado',
    'Notas',
  ];
  const rows = orders.map((o) => {
    const products = (o.items ?? []).map((it) => `${it.quantity}x ${it.product_name}`).join('; ');
    return [
      o.id.slice(0, 6).toUpperCase(),
      o.created_at,
      o.customer_name,
      o.customer_phone,
      o.customer_address ?? '',
      products,
      Number(o.subtotal).toFixed(2),
      Number(o.discount).toFixed(2),
      Number(o.delivery_cost).toFixed(2),
      Number(o.total).toFixed(2),
      o.currency,
      ORDER_STATUS_LABEL[o.status] ?? o.status,
      o.notes ?? '',
    ]
      .map(esc)
      .join(',');
  });
  return '\uFEFF' + [header.map(esc).join(','), ...rows].join('\r\n');
}

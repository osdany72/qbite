'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CreditCard,
  Gift,
  LayoutDashboard,
  QrCode,
  ReceiptText,
  Settings,
  TrendingUp,
  UtensilsCrossed,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const ITEMS = [
  { href: '/dashboard', label: 'Resumen', icon: LayoutDashboard },
  { href: '/dashboard/menu', label: 'Menú', icon: UtensilsCrossed },
  { href: '/dashboard/orders', label: 'Pedidos', icon: ReceiptText },
  { href: '/dashboard/qr', label: 'QR y link', icon: QrCode },
  { href: '/dashboard/crecimiento', label: 'Crecimiento', icon: TrendingUp },
  { href: '/dashboard/referidos', label: 'Referidos', icon: Gift },
  { href: '/dashboard/plan', label: 'Plan', icon: CreditCard },
  { href: '/dashboard/settings', label: 'Ajustes', icon: Settings },
];

function isActive(pathname: string, href: string) {
  if (href === '/dashboard') return pathname === '/dashboard';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardNav() {
  const pathname = usePathname();
  return (
    <>
      {/* Sidebar escritorio */}
      <nav className="hidden flex-col gap-1 md:flex" aria-label="Panel">
        {ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-bold transition-colors',
                active ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-sand hover:text-ink'
              )}
            >
              <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Navegación móvil horizontal */}
      <nav className="thin-scroll -mx-4 flex gap-1.5 overflow-x-auto px-4 md:hidden" aria-label="Panel móvil">
        {ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-bold transition-colors',
                active ? 'bg-ink text-paper' : 'border border-line bg-card text-ink-2'
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

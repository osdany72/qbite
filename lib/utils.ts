import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function money(value: number, currency = 'USD') {
  const n = Number.isFinite(value) ? value : 0;
  try {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
      .format(n)
      .replace(/\u00a0/g, ' ');
  } catch {
    return `$${n.toFixed(2)}`;
  }
}

export function slugify(input: string) {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function normalizePhone(input: string) {
  return input.replace(/[^\d]/g, '');
}

export function waLink(phone: string, text: string) {
  const digits = normalizePhone(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function formatDateTime(iso: string, opts?: Intl.DateTimeFormatOptions) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short',
    ...opts,
  }).format(d);
}

export function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' }).format(d);
}

/** Hora actual (HH:MM) en una zona horaria IANA. */
export function localTimeHHMM(date: Date, timezone: string) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  }
}

/** ¿Está abierto ahora según hours_enabled/open_time/close_time? Soporta horarios que cruzan medianoche. */
export function isOpenNow(
  business: { hours_enabled: boolean; open_time: string; close_time: string; timezone: string },
  now = new Date()
): boolean {
  if (!business.hours_enabled) return true;
  const nowHM = localTimeHHMM(now, business.timezone || 'America/Havana');
  const open = (business.open_time || '00:00').slice(0, 5);
  const close = (business.close_time || '23:59').slice(0, 5);
  if (open === close) return true;
  if (open < close) return nowHM >= open && nowHM < close;
  return nowHM >= open || nowHM < close;
}

export function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

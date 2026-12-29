'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  addStaffAction,
  createCouponAction,
  createZoneAction,
  deleteCouponAction,
  deleteZoneAction,
  removeStaffAction,
  toggleCouponAction,
} from '@/app/dashboard/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import type { Coupon, Plan, ShippingZone, StaffMember } from '@/lib/types';
import { formatDate, money } from '@/lib/utils';

function useRefresh() {
  const router = useRouter();
  return React.useCallback(() => router.refresh(), [router]);
}

// ============================================================
// CUPONES
// ============================================================

export function CouponsPanel({
  coupons,
  plan,
  currency,
}: {
  coupons: Coupon[];
  plan: Plan;
  currency: string;
}) {
  const refresh = useRefresh();
  const [code, setCode] = React.useState('');
  const [type, setType] = React.useState<'percentage' | 'fixed'>('percentage');
  const [value, setValue] = React.useState('10');
  const [maxUses, setMaxUses] = React.useState('');
  const [expires, setExpires] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const atLimit = plan === 'normal' && coupons.length >= 1;

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (code.trim().length < 3) return toast.error('El código debe tener al menos 3 caracteres.');
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return toast.error('Escribe un valor válido.');
    if (type === 'percentage' && num > 100) return toast.error('El porcentaje no puede superar 100%.');
    setSaving(true);
    const res = await createCouponAction({
      code,
      type,
      value: num,
      max_uses: maxUses.trim() === '' ? null : Number(maxUses),
      expires_at: expires ? new Date(`${expires}T23:59:59`).toISOString() : null,
    });
    setSaving(false);
    if (!res.ok) return toast.error(res.error);
    toast.success('Cupón creado');
    setCode('');
    setMaxUses('');
    setExpires('');
    refresh();
  }

  async function toggle(c: Coupon) {
    setBusyId(c.id);
    const res = await toggleCouponAction(c.id, !c.active);
    setBusyId(null);
    if (!res.ok) return toast.error(res.error);
    toast.success(c.active ? 'Cupón desactivado' : 'Cupón activado');
    refresh();
  }

  async function remove(c: Coupon) {
    setBusyId(c.id);
    const res = await deleteCouponAction(c.id);
    setBusyId(null);
    if (!res.ok) return toast.error(res.error);
    toast.success('Cupón eliminado');
    refresh();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
      <form onSubmit={create} className="rounded-2xl border border-line bg-card p-5">
        <h2 className="font-display text-xl text-ink">Nuevo cupón</h2>
        <p className="mt-1 text-sm text-muted">
          {plan === 'normal' ? 'Tu plan Normal incluye 1 cupón. Con Premium son ilimitados.' : 'Crea todos los cupones que necesites.'}
        </p>
        {atLimit ? (
          <div className="mt-4 rounded-xl border border-line bg-paper px-4 py-3 text-sm text-muted">
            Ya tienes tu cupón del plan Normal. Pásate a Premium para crear cupones ilimitados.{' '}
            <a href="/dashboard/plan?plan=premium&billing=monthly" className="font-bold text-accent underline">
              Ver Premium
            </a>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div>
              <Label htmlFor="c-code">Código *</Label>
              <Input
                id="c-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                placeholder="Ej. BIENVENIDO"
                maxLength={20}
                className="font-mono uppercase"
                required
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="c-type">Tipo</Label>
                <Select id="c-type" value={type} onChange={(e) => setType(e.target.value as 'percentage' | 'fixed')}>
                  <option value="percentage">Porcentaje (%)</option>
                  <option value="fixed">Monto fijo ({currency})</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="c-value">{type === 'percentage' ? 'Descuento (%)' : `Monto (${currency})`} *</Label>
                <Input id="c-value" type="number" min="0.01" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} required />
              </div>
              <div>
                <Label htmlFor="c-max">Límite de usos</Label>
                <Input id="c-max" type="number" min="1" step="1" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} placeholder="Ilimitado" />
              </div>
              <div>
                <Label htmlFor="c-exp">Vence</Label>
                <Input id="c-exp" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
              </div>
            </div>
            <Button type="submit" disabled={saving} className="w-full" data-testid="create-coupon">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
              Crear cupón
            </Button>
          </div>
        )}
      </form>

      <div className="rounded-2xl border border-line bg-card">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-display text-xl text-ink">Tus cupones</h2>
          <p className="mt-0.5 text-sm text-muted">{coupons.length} cupón{coupons.length === 1 ? '' : 'es'} creado{coupons.length === 1 ? '' : 's'}.</p>
        </div>
        {coupons.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">Aún no tienes cupones. Crea el primero para atraer más pedidos.</p>
        ) : (
          <ul className="divide-y divide-line">
            {coupons.map((c) => (
              <li key={c.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center" data-testid={`coupon-${c.code}`}>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-sand px-2.5 py-1 font-mono text-sm font-extrabold text-ink">{c.code}</span>
                    <Badge variant={c.active ? 'green' : 'neutral'}>{c.active ? 'Activo' : 'Inactivo'}</Badge>
                  </div>
                  <p className="mt-1.5 text-sm text-ink-2" suppressHydrationWarning>
                    {c.type === 'percentage' ? `${c.value}% de descuento` : `${money(c.value, currency)} de descuento`}
                    {' · '}
                    {c.max_uses === null ? 'Usos ilimitados' : `${c.used_count} de ${c.max_uses} usos`}
                    {c.expires_at ? ` · Vence ${formatDate(c.expires_at)}` : ' · Sin vencimiento'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Switch checked={c.active} disabled={busyId === c.id} onCheckedChange={() => void toggle(c)} aria-label={`Activar o desactivar cupón ${c.code}`} />
                  <Button variant="ghost" size="icon-sm" disabled={busyId === c.id} onClick={() => void remove(c)} aria-label={`Eliminar cupón ${c.code}`}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ============================================================
// ZONAS DE ENVÍO
// ============================================================

export function ZonesPanel({ zones, currency }: { zones: ShippingZone[]; currency: string }) {
  const refresh = useRefresh();
  const [name, setName] = React.useState('');
  const [cost, setCost] = React.useState('2');
  const [minOrder, setMinOrder] = React.useState('10');
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return toast.error('Escribe un nombre para la zona.');
    setSaving(true);
    const res = await createZoneAction({ name, cost: Number(cost) || 0, min_order: Number(minOrder) || 0 });
    setSaving(false);
    if (!res.ok) return toast.error(res.error);
    toast.success('Zona creada');
    setName('');
    refresh();
  }

  async function remove(id: string) {
    setBusyId(id);
    const res = await deleteZoneAction(id);
    setBusyId(null);
    if (!res.ok) return toast.error(res.error);
    toast.success('Zona eliminada');
    refresh();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
      <form onSubmit={create} className="rounded-2xl border border-line bg-card p-5">
        <h2 className="font-display text-xl text-ink">Nueva zona de envío</h2>
        <p className="mt-1 text-sm text-muted">Define barrios o zonas con su costo y pedido mínimo. Tus clientes la eligen al pedir a domicilio.</p>
        <div className="mt-4 space-y-4">
          <div>
            <Label htmlFor="z-name">Nombre de la zona *</Label>
            <Input id="z-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Vedado, Centro, Playa…" maxLength={60} required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="z-cost">Costo de envío ({currency})</Label>
              <Input id="z-cost" type="number" min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="z-min">Pedido mínimo ({currency})</Label>
              <Input id="z-min" type="number" min="0" step="0.01" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} />
            </div>
          </div>
          <Button type="submit" disabled={saving} className="w-full" data-testid="create-zone">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
            Crear zona
          </Button>
        </div>
      </form>

      <div className="rounded-2xl border border-line bg-card">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-display text-xl text-ink">Tus zonas</h2>
          <p className="mt-0.5 text-sm text-muted">{zones.length} zona{zones.length === 1 ? '' : 's'} activa{zones.length === 1 ? '' : 's'}. Si no creas zonas, se aplica el costo de envío general de Ajustes.</p>
        </div>
        {zones.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">Aún no tienes zonas. Mientras tanto se usa el costo de envío general.</p>
        ) : (
          <ul className="divide-y divide-line">
            {zones.map((z) => (
              <li key={z.id} className="flex items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-ink">{z.name}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    Envío {money(z.cost, currency)} · Pedido mínimo {money(z.min_order, currency)}
                  </p>
                </div>
                <Button variant="ghost" size="icon-sm" disabled={busyId === z.id} onClick={() => void remove(z.id)} aria-label={`Eliminar zona ${z.name}`}>
                  {busyId === z.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Trash2 className="h-4 w-4" aria-hidden />}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ============================================================
// EQUIPO
// ============================================================

export function StaffPanel({ staff }: { staff: StaffMember[] }) {
  const refresh = useRefresh();
  const [email, setEmail] = React.useState('');
  const [role, setRole] = React.useState<'manager' | 'staff'>('staff');
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const full = staff.length >= 3;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return toast.error('Escribe un correo válido.');
    setSaving(true);
    const res = await addStaffAction({ email, role });
    setSaving(false);
    if (!res.ok) return toast.error(res.error);
    toast.success('Invitación registrada');
    setEmail('');
    refresh();
  }

  async function remove(id: string) {
    setBusyId(id);
    const res = await removeStaffAction(id);
    setBusyId(null);
    if (!res.ok) return toast.error(res.error);
    toast.success('Miembro eliminado');
    refresh();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
      <form onSubmit={add} className="rounded-2xl border border-line bg-card p-5">
        <h2 className="font-display text-xl text-ink">Añadir miembro del equipo</h2>
        <p className="mt-1 text-sm text-muted">Hasta 3 cuentas además de la tuya. Podrán entrar con su correo mediante enlace mágico.</p>
        {full ? (
          <p className="mt-4 rounded-xl border border-line bg-paper px-4 py-3 text-sm text-muted">Ya usaste las 3 cuentas de equipo de tu plan Premium.</p>
        ) : (
          <div className="mt-4 space-y-4">
            <div>
              <Label htmlFor="st-email">Correo *</Label>
              <Input id="st-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="encargado@tunegocio.com" required />
            </div>
            <div>
              <Label htmlFor="st-role">Rol</Label>
              <Select id="st-role" value={role} onChange={(e) => setRole(e.target.value as 'manager' | 'staff')}>
                <option value="staff">Personal (pedidos y menú)</option>
                <option value="manager">Encargado (pedidos, menú y ajustes)</option>
              </Select>
            </div>
            <Button type="submit" disabled={saving} className="w-full" data-testid="add-staff">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
              Añadir al equipo
            </Button>
            <p className="hint">
              Para que pueda entrar, pídele que inicie sesión con ese mismo correo en /login. Sus permisos se aplican según el rol.
            </p>
          </div>
        )}
      </form>

      <div className="rounded-2xl border border-line bg-card">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-display text-xl text-ink">Equipo</h2>
          <p className="mt-0.5 text-sm text-muted">{staff.length} de 3 cuentas disponibles.</p>
        </div>
        {staff.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">Aún no has añadido a nadie.</p>
        ) : (
          <ul className="divide-y divide-line">
            {staff.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-ink">{s.email ?? 'Sin correo'}</p>
                  <p className="mt-0.5 text-xs text-muted" suppressHydrationWarning>
                    {s.role === 'manager' ? 'Encargado' : 'Personal'} · desde {formatDate(s.created_at)}
                  </p>
                </div>
                <Button variant="ghost" size="icon-sm" disabled={busyId === s.id} onClick={() => void remove(s.id)} aria-label={`Quitar ${s.email ?? 'miembro'}`}>
                  {busyId === s.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Trash2 className="h-4 w-4" aria-hidden />}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

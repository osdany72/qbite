'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Clock, Globe, ImagePlus, Loader2, LockKeyhole, Palette, Save, Store, Truck, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { updateBusinessSettings } from '@/app/dashboard/actions';
import { Button } from '@/components/ui/button';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { uploadImageFile } from '@/lib/upload-client';
import type { Business, BusinessSettingsInput } from '@/lib/types';
import { cn, normalizePhone } from '@/lib/utils';

const THEMES: Array<{ id: string; name: string; hint: string; bg: string; card: string; text: string; accent: string; border: string }> = [
  { id: 'clasico', name: 'Clásico', hint: 'Cálido y luminoso, ideal para comida casera.', bg: '#FFF8F2', card: '#FFFFFF', text: '#1E1410', accent: '#C93C16', border: '#EADDD3' },
  { id: 'oscuro', name: 'Oscuro', hint: 'Negro carbón con detalles dorados. Muy legible de noche.', bg: '#14110E', card: '#1F1A16', text: '#F7EFE7', accent: '#E8B25C', border: '#D9B25F' },
  { id: 'elegante', name: 'Elegante', hint: 'Burdeos y crema para restaurantes y cafeterías.', bg: '#FBF5EF', card: '#FFFFFF', text: '#2A1518', accent: '#7B1E2B', border: '#E7D6CC' },
  { id: 'minimal', name: 'Minimal', hint: 'Blanco y negro, tipografía limpia. Sin distracciones.', bg: '#FFFFFF', card: '#FAFAFA', text: '#111111', accent: '#111111', border: '#E5E5E5' },
  { id: 'brasas', name: 'Brasas', hint: 'Parrilla y humo: negro profundo con naranja vivo.', bg: '#121212', card: '#1C1B1A', text: '#F5F1EA', accent: '#FF7A33', border: '#FF8A4C' },
];

const CURRENCIES = ['USD', 'EUR', 'MXN', 'CUP', 'COP', 'ARS', 'CLP', 'PEN', 'DOP', 'VES', 'BOB'];

const PHONE_COUNTRY_CODES = [
  { code: '+1', label: 'EE. UU. / Canadá (+1)' },
  { code: '+52', label: 'México (+52)' },
  { code: '+53', label: 'Cuba (+53)' },
  { code: '+54', label: 'Argentina (+54)' },
  { code: '+55', label: 'Brasil (+55)' },
  { code: '+56', label: 'Chile (+56)' },
  { code: '+57', label: 'Colombia (+57)' },
  { code: '+58', label: 'Venezuela (+58)' },
  { code: '+502', label: 'Guatemala (+502)' },
  { code: '+503', label: 'El Salvador (+503)' },
  { code: '+504', label: 'Honduras (+504)' },
  { code: '+505', label: 'Nicaragua (+505)' },
  { code: '+506', label: 'Costa Rica (+506)' },
  { code: '+507', label: 'Panamá (+507)' },
  { code: '+591', label: 'Bolivia (+591)' },
  { code: '+593', label: 'Ecuador (+593)' },
  { code: '+51', label: 'Perú (+51)' },
  { code: '+595', label: 'Paraguay (+595)' },
  { code: '+598', label: 'Uruguay (+598)' },
  { code: '+34', label: 'España (+34)' },
  { code: '+44', label: 'Reino Unido (+44)' },
];

function splitPhone(value: string | null | undefined): { code: string; number: string } {
  const raw = (value ?? '').trim();
  if (!raw) return { code: '+53', number: '' };
  const match = raw.match(/^(\+\d{1,4})\s*(.*)$/);
  if (match) {
    const code = match[1];
    const known = PHONE_COUNTRY_CODES.find((c) => c.code === code);
    return { code: known ? code : '+53', number: match[2].trim() };
  }
  const digits = raw.replace(/\D/g, '');
  const known = [...PHONE_COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length).find((c) => {
    const codeDigits = c.code.replace(/\D/g, '');
    return digits.startsWith(codeDigits) && digits.length > codeDigits.length;
  });
  if (known) {
    const codeDigits = known.code.replace(/\D/g, '');
    return { code: known.code, number: digits.slice(codeDigits.length) };
  }
  return { code: '+53', number: raw };
}
const TIMEZONES = [
  { value: 'America/Havana', label: 'La Habana (Cuba)' },
  { value: 'America/Bogota', label: 'Bogotá (Colombia)' },
  { value: 'America/Caracas', label: 'Caracas (Venezuela)' },
  { value: 'America/Mexico_City', label: 'Ciudad de México (México)' },
  { value: 'America/Santo_Domingo', label: 'Santo Domingo (Rep. Dominicana)' },
  { value: 'America/New_York', label: 'Nueva York (EE. UU.)' },
  { value: 'America/Los_Angeles', label: 'Los Ángeles (EE. UU.)' },
  { value: 'America/Argentina/Buenos_Aires', label: 'Buenos Aires (Argentina)' },
  { value: 'America/Santiago', label: 'Santiago (Chile)' },
  { value: 'America/Lima', label: 'Lima (Perú)' },
  { value: 'America/Panama', label: 'Panamá' },
  { value: 'Europe/Madrid', label: 'Madrid (España)' },
];

function SectionCard({
  icon: Icon,
  title,
  description,
  children,
  id,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="rounded-2xl border border-line bg-card">
      <div className="flex items-start gap-3 border-b border-line px-5 py-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 className="font-display text-xl leading-tight text-ink">{title}</h2>
          <p className="mt-0.5 text-sm text-muted">{description}</p>
        </div>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function LockNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2 flex items-start gap-1.5 rounded-xl border border-line bg-paper px-3 py-2 text-xs leading-relaxed text-muted">
      <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function SettingsForm({
  business,
  flags,
}: {
  business: Business;
  flags: { hours: boolean; brandCustom: boolean; customDomain: boolean; pdfReports: boolean };
}) {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);
  const [hydrated, setHydrated] = React.useState(false);
  const [uploadingLogo, setUploadingLogo] = React.useState(false);
  const logoInput = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setHydrated(true);
  }, []);

  const [whatsappCountry, setWhatsappCountry] = React.useState(splitPhone(business.whatsapp).code);
  const [whatsappNumber, setWhatsappNumber] = React.useState(splitPhone(business.whatsapp).number);
  const [phoneCountry, setPhoneCountry] = React.useState(splitPhone(business.phone).code);
  const [phoneNumber, setPhoneNumber] = React.useState(splitPhone(business.phone).number);

  const [form, setForm] = React.useState({
    name: business.name,
    slug: business.slug,
    whatsapp: business.whatsapp ?? '',
    phone: business.phone ?? '',
    address: business.address ?? '',
    map_url: business.map_url ?? '',
    welcome_message: business.welcome_message ?? '',
    delivery_zone: business.delivery_zone ?? '',
    delivery_cost: String(business.delivery_cost ?? 0),
    delivery_min: String(business.delivery_min ?? 0),
    delivery_time: business.delivery_time ?? '',
    primary_currency: business.primary_currency,
    secondary_enabled: business.secondary_enabled,
    secondary_currency: business.secondary_currency,
    exchange_rate: String(business.exchange_rate ?? 1),
    hours_enabled: flags.hours && business.hours_enabled,
    open_time: business.open_time,
    close_time: business.close_time,
    timezone: business.timezone,
    theme: business.theme,
    brand_color: business.brand_color ?? '',
    logo_url: business.logo_url ?? '',
    custom_domain: flags.customDomain ? (business.custom_domain ?? '') : '',
  });

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function handleLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('El logo supera los 2 MB. Usa una imagen más ligera.');
      return;
    }
    setUploadingLogo(true);
    const res = await uploadImageFile(file);
    setUploadingLogo(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    set('logo_url', res.url);
    toast.success('Logo listo. Recuerda guardar los cambios.');
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.name.trim().length < 2) return toast.error('Escribe el nombre del negocio.');
    const whatsappFull = whatsappNumber.trim() ? `${whatsappCountry} ${whatsappNumber.trim()}` : '';
    const phoneFull = phoneNumber.trim() ? `${phoneCountry} ${phoneNumber.trim()}` : '';
    if (whatsappFull && normalizePhone(whatsappFull).length < 8) {
      return toast.error('El WhatsApp debe incluir el código de país y al menos 8 dígitos.');
    }
    const rate = Number(form.exchange_rate);
    if (form.secondary_enabled && (!Number.isFinite(rate) || rate <= 0)) {
      return toast.error('La tasa de cambio debe ser mayor que 0.');
    }
    const payload: BusinessSettingsInput = {
      name: form.name,
      slug: form.slug,
      whatsapp: whatsappFull || null,
      phone: phoneFull || null,
      address: form.address || null,
      map_url: form.map_url || null,
      welcome_message: form.welcome_message || null,
      delivery_zone: form.delivery_zone || null,
      delivery_cost: Number(form.delivery_cost) || 0,
      delivery_min: Number(form.delivery_min) || 0,
      delivery_time: form.delivery_time || null,
      primary_currency: form.primary_currency,
      secondary_enabled: form.secondary_enabled,
      secondary_currency: form.secondary_currency,
      exchange_rate: Number(form.exchange_rate) || 1,
      hours_enabled: form.hours_enabled,
      open_time: form.open_time,
      close_time: form.close_time,
      timezone: form.timezone,
      theme: form.theme,
    };
    if (flags.brandCustom) {
      payload.brand_color = form.brand_color || null;
      payload.logo_url = form.logo_url || null;
    }
    if (flags.customDomain) {
      payload.custom_domain = form.custom_domain || null;
    }

    setSaving(true);
    const res = await updateBusinessSettings(payload);
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success('Ajustes guardados');
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-6" data-testid="settings-form" data-hydrated={hydrated ? 'true' : 'false'}>
      {/* Datos del negocio */}
      <SectionCard icon={Store} title="Datos del negocio" description="Así te ven tus clientes en el menú y en WhatsApp.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="s-name">Nombre del negocio *</Label>
            <Input id="s-name" value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={80} required />
          </div>
          <div>
            <Label htmlFor="s-slug">Link de tu menú</Label>
            <div className="flex items-stretch overflow-hidden rounded-xl border border-line bg-paper shadow-sm focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30">
              <span className="flex items-center border-r border-line bg-sand/60 px-3 text-sm font-semibold text-muted">/m/</span>
              <input
                id="s-slug"
                value={form.slug}
                onChange={(e) => set('slug', e.target.value)}
                className="min-h-[44px] w-full bg-transparent px-3 text-sm font-semibold text-ink outline-none"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={60}
              />
            </div>
            <p className="mt-1.5 hint">Si lo cambias, tus clientes con el link o QR anterior no llegarán al menú.</p>
          </div>
          <div>
            <Label htmlFor="s-wa">WhatsApp para pedidos *</Label>
            <div className="flex gap-2">
              <Select
                id="s-wa-country"
                value={whatsappCountry}
                onChange={(e) => setWhatsappCountry(e.target.value)}
                className="w-[150px] shrink-0"
                aria-label="Código de país de WhatsApp"
              >
                {PHONE_COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} {c.label.split(' (')[0]}
                  </option>
                ))}
              </Select>
              <Input
                id="s-wa"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="5512 3456"
                inputMode="tel"
                className="flex-1"
              />
            </div>
            <p className="mt-1.5 hint">Elige tu país y escribe el número sin el código. Aquí se abren los pedidos.</p>
          </div>
          <div>
            <Label htmlFor="s-phone">Teléfono visible (opcional)</Label>
            <div className="flex gap-2">
              <Select
                id="s-phone-country"
                value={phoneCountry}
                onChange={(e) => setPhoneCountry(e.target.value)}
                className="w-[150px] shrink-0"
                aria-label="Código de país del teléfono"
              >
                {PHONE_COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} {c.label.split(' (')[0]}
                  </option>
                ))}
              </Select>
              <Input
                id="s-phone"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="5512 3456"
                inputMode="tel"
                className="flex-1"
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="s-address">Dirección</Label>
            <Input id="s-address" value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="Calle, número, barrio, ciudad" maxLength={200} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="s-map">Link de Google Maps (opcional)</Label>
            <Input id="s-map" value={form.map_url} onChange={(e) => set('map_url', e.target.value)} placeholder="https://maps.google.com/…" />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="s-welcome">Mensaje de bienvenida</Label>
            <Textarea id="s-welcome" value={form.welcome_message} onChange={(e) => set('welcome_message', e.target.value)} placeholder="Ej. Bienvenido. Pide por WhatsApp y te confirmamos en minutos." rows={2} maxLength={300} />
          </div>
        </div>
      </SectionCard>

      {/* Entrega */}
      <SectionCard icon={Truck} title="Delivery y recogida" description="Costos y condiciones para pedidos a domicilio. La recogida en el local siempre está disponible.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="s-zone">Zona de entrega</Label>
            <Input id="s-zone" value={form.delivery_zone} onChange={(e) => set('delivery_zone', e.target.value)} placeholder="Ej. Centro y zonas cercanas" maxLength={200} />
          </div>
          <div>
            <Label htmlFor="s-dcost">Costo de envío ({form.primary_currency})</Label>
            <Input id="s-dcost" type="number" min="0" step="0.01" value={form.delivery_cost} onChange={(e) => set('delivery_cost', e.target.value)} />
          </div>
          <div>
            <Label htmlFor="s-dmin">Pedido mínimo para delivery ({form.primary_currency})</Label>
            <Input id="s-dmin" type="number" min="0" step="0.01" value={form.delivery_min} onChange={(e) => set('delivery_min', e.target.value)} />
          </div>
          <div>
            <Label htmlFor="s-dtime">Tiempo estimado de entrega</Label>
            <Input id="s-dtime" value={form.delivery_time} onChange={(e) => set('delivery_time', e.target.value)} placeholder="Ej. 30-45 min" maxLength={60} />
          </div>
        </div>
        <p className="mt-3 hint">
          En Premium puedes crear zonas por barrio con costos y mínimos distintos desde{' '}
          <a href="/dashboard/crecimiento?tab=zonas" className="font-bold text-accent underline">
            Crecimiento → Zonas de envío
          </a>
          .
        </p>
      </SectionCard>

      {/* Monedas */}
      <SectionCard icon={Wallet} title="Monedas" description="Cobra en tu moneda principal y muestra una referencia en otra moneda si lo necesitas.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="s-cur">Moneda principal</Label>
            <Select id="s-cur" value={form.primary_currency} onChange={(e) => set('primary_currency', e.target.value)}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-paper px-4 py-3">
              <span>
                <span className="block text-sm font-bold text-ink">Mostrar segunda moneda</span>
                <span className="block text-xs text-muted">Solo como referencia visual en el menú.</span>
              </span>
              <Switch checked={form.secondary_enabled} onCheckedChange={(v) => set('secondary_enabled', v)} aria-label="Mostrar segunda moneda" />
            </label>
          </div>
          {form.secondary_enabled && (
            <>
              <div>
                <Label htmlFor="s-cur2">Moneda secundaria</Label>
                <Select id="s-cur2" value={form.secondary_currency} onChange={(e) => set('secondary_currency', e.target.value)}>
                  {CURRENCIES.filter((c) => c !== form.primary_currency).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="s-rate">Tasa de cambio</Label>
                <Input id="s-rate" type="number" min="0.0001" step="any" value={form.exchange_rate} onChange={(e) => set('exchange_rate', e.target.value)} />
                <p className="mt-1.5 hint">
                  1 {form.primary_currency} = {form.exchange_rate || '0'} {form.secondary_currency}. Los pedidos y pagos se guardan en la moneda principal.
                </p>
              </div>
            </>
          )}
        </div>
      </SectionCard>

      {/* Horario */}
      <SectionCard icon={Clock} title="Horario de apertura" description="Muestra si estás abierto y bloquea pedidos fuera de horario.">
        {flags.hours ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-paper px-4 py-3 sm:col-span-2">
              <span>
                <span className="block text-sm font-bold text-ink">Activar horario</span>
                <span className="block text-xs text-muted">Fuera del horario, los clientes ven &quot;Cerrado&quot; y no pueden enviar pedidos.</span>
              </span>
              <Switch checked={form.hours_enabled} onCheckedChange={(v) => set('hours_enabled', v)} aria-label="Activar horario" id="s-hours" />
            </label>
            <div>
              <Label htmlFor="s-open">Hora de apertura</Label>
              <Input id="s-open" type="time" value={form.open_time} onChange={(e) => set('open_time', e.target.value)} disabled={!form.hours_enabled} />
            </div>
            <div>
              <Label htmlFor="s-close">Hora de cierre</Label>
              <Input id="s-close" type="time" value={form.close_time} onChange={(e) => set('close_time', e.target.value)} disabled={!form.hours_enabled} />
              <p className="mt-1.5 hint">Si cierras después de medianoche, pon una hora menor que la de apertura (ej. 09:00 a 02:00).</p>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="s-tz">Zona horaria</Label>
              <Select id="s-tz" value={form.timezone} onChange={(e) => set('timezone', e.target.value)} disabled={!form.hours_enabled}>
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        ) : (
          <>
            <div className="rounded-xl border border-dashed border-line bg-paper px-4 py-5 text-sm text-muted">
              El horario de apertura y cierre está disponible desde el plan Normal.
            </div>
            <LockNote>
              Con Normal o Premium tu menú muestra automáticamente si estás abierto y deja de aceptar pedidos fuera de horario.{' '}
              <a href="/dashboard/plan?plan=normal&billing=monthly" className="font-bold text-accent underline">
                Mejorar plan
              </a>
            </LockNote>
          </>
        )}
      </SectionCard>

      {/* Apariencia */}
      <SectionCard icon={Palette} title="Apariencia de tu menú" description="Elige el estilo visual de tu carta pública. No cambia el tema claro u oscuro de tu panel.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEMES.map((t) => {
            const active = form.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => set('theme', t.id)}
                aria-pressed={active}
                className={cn(
                  'rounded-2xl border p-3 text-left transition-colors',
                  active ? 'border-brand ring-2 ring-brand/25' : 'border-line hover:border-ink/30'
                )}
                data-testid={`theme-${t.id}`}
              >
                <div className="h-20 overflow-hidden rounded-xl border p-2.5" style={{ backgroundColor: t.bg, borderColor: t.border }}>
                  <div className="h-2.5 w-16 rounded-full" style={{ backgroundColor: t.accent }} />
                  <div className="mt-2 flex gap-1.5">
                    <div className="h-9 w-9 rounded-lg" style={{ backgroundColor: t.accent, opacity: 0.85 }} />
                    <div className="flex-1 space-y-1 pt-0.5">
                      <div className="h-2 w-3/4 rounded-full" style={{ backgroundColor: t.text, opacity: 0.85 }} />
                      <div className="h-1.5 w-1/2 rounded-full" style={{ backgroundColor: t.text, opacity: 0.35 }} />
                      <div className="h-2 w-1/3 rounded-full" style={{ backgroundColor: t.accent }} />
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-sm font-extrabold text-ink">{t.name}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{t.hint}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid gap-5 border-t border-line pt-5 lg:grid-cols-2">
          <div>
            <Label htmlFor="s-color">Color de marca propio</Label>
            {flags.brandCustom ? (
              <div className="flex items-center gap-2">
                <input
                  id="s-color"
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(form.brand_color) ? form.brand_color : '#C93C16'}
                  onChange={(e) => set('brand_color', e.target.value)}
                  className="h-11 w-14 cursor-pointer rounded-xl border border-line bg-card p-1"
                  aria-label="Selector de color de marca"
                />
                <Input
                  value={form.brand_color}
                  onChange={(e) => set('brand_color', e.target.value)}
                  placeholder="#C93C16 (vacío = color por defecto)"
                  maxLength={7}
                />
                {form.brand_color && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => set('brand_color', '')}>
                    Quitar
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <input type="color" value="#C93C16" disabled className="h-11 w-14 rounded-xl border border-line bg-card p-1 opacity-50" aria-label="Color de marca (bloqueado)" />
                  <Input value="" placeholder="Disponible en Premium" disabled readOnly />
                </div>
                <LockNote>
                  Personaliza botones, precios y acentos con tu color. Disponible en Premium.{' '}
                  <a href="/dashboard/plan?plan=premium&billing=monthly" className="font-bold text-accent underline">
                    Ver Premium
                  </a>
                </LockNote>
              </>
            )}
          </div>

          <div>
            <Label>Logo de tu negocio</Label>
            {flags.brandCustom ? (
              <div className="flex items-center gap-3">
                <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-paper">
                  {form.logo_url ? (
                    <img src={form.logo_url} alt="Vista previa del logo" className="h-full w-full object-cover" />
                  ) : (
                    <ImagePlus className="h-5 w-5 text-muted" aria-hidden />
                  )}
                </div>
                <input ref={logoInput} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleLogo} />
                <Button type="button" variant="secondary" size="sm" onClick={() => logoInput.current?.click()} disabled={uploadingLogo}>
                  {uploadingLogo ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ImagePlus className="h-4 w-4" aria-hidden />}
                  Subir logo
                </Button>
                {form.logo_url && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => set('logo_url', '')}>
                    Quitar
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <div className="grid h-14 w-14 place-items-center rounded-xl border border-dashed border-line bg-paper text-muted">
                    <ImagePlus className="h-5 w-5" aria-hidden />
                  </div>
                  <Input value="" placeholder="Disponible en Premium" disabled readOnly />
                </div>
                <LockNote>Sube tu logo para reemplazar la inicial en el encabezado de tu menú.</LockNote>
              </>
            )}
          </div>
        </div>
      </SectionCard>

      {/* Dominio */}
      <SectionCard icon={Globe} title="Dominio personalizado" description="Usa una dirección propia como menu.tunegocio.com en lugar de qbite.app/m/tu-negocio.">
        {flags.customDomain ? (
          <>
            <Label htmlFor="s-domain">Tu dominio</Label>
            <Input id="s-domain" value={form.custom_domain} onChange={(e) => set('custom_domain', e.target.value)} placeholder="menu.tunegocio.com" autoCapitalize="none" spellCheck={false} />
            <p className="mt-2 hint">
              Después de guardarlo, apunta un registro CNAME en tu proveedor de dominio hacia el destino que te indique Cloudflare al añadir el dominio personalizado. La activación del certificado puede tardar unos minutos.
            </p>
          </>
        ) : (
          <>
            <Input value="" placeholder="Disponible en Premium" disabled readOnly />
            <LockNote>
              El dominio personalizado está disponible en el plan Premium. Incluye configuración asistida por nuestro equipo.{' '}
              <a href="/dashboard/plan?plan=premium&billing=monthly" className="font-bold text-accent underline">
                Conocer Premium
              </a>
            </LockNote>
          </>
        )}
      </SectionCard>

      <div className="sticky bottom-3 z-20 flex items-center justify-between gap-3 rounded-2xl border border-line bg-card/95 px-4 py-3 shadow-soft backdrop-blur">
        <p className="text-xs text-muted">Los cambios se publican al instante en tu menú.</p>
        <Button type="submit" disabled={saving} data-testid="save-settings">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
          Guardar cambios
        </Button>
      </div>
    </form>
  );
}

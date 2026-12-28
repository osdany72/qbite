'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { slugify } from '@/lib/utils';

export function OnboardingForm({ defaultWhatsapp = '' }: { defaultWhatsapp?: string }) {
  const router = useRouter();
  const [name, setName] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [whatsapp, setWhatsapp] = React.useState(defaultWhatsapp);
  const [saving, setSaving] = React.useState(false);

  const effectiveSlug = slugTouched ? slugify(slug) : slugify(name);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return toast.error('Escribe el nombre de tu negocio.');
    if (effectiveSlug.length < 3) return toast.error('El link debe tener al menos 3 caracteres (letras, números o guiones).');
    if (whatsapp.replace(/\D/g, '').length < 8) return toast.error('Escribe tu WhatsApp con código de país, por ejemplo +53 5512 3456.');
    setSaving(true);
    try {
      const res = await fetch('/api/business', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), slug: effectiveSlug, whatsapp: whatsapp.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast.error(data.error ?? 'No se pudo crear tu negocio.');
        setSaving(false);
        return;
      }
      toast.success('¡Listo! Ahora arma tu menú.');
      router.push('/dashboard');
      router.refresh();
    } catch {
      toast.error('Error de conexión. Inténtalo de nuevo.');
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label="Nombre del negocio" htmlFor="biz-name">
        <Input
          id="biz-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ej. Sabor Criollo"
          maxLength={80}
          autoFocus
          required
        />
      </Field>

      <Field label="Link de tu menú" htmlFor="biz-slug" hint="Solo minúsculas, números y guiones. Podrás cambiarlo más tarde.">
        <div className="flex items-stretch overflow-hidden rounded-xl border border-line bg-card shadow-sm focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30">
          <span className="flex items-center border-r border-line bg-sand/60 px-3 text-sm font-semibold text-muted">/m/</span>
          <input
            id="biz-slug"
            value={slugTouched ? slug : effectiveSlug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            placeholder="sabor-criollo"
            maxLength={60}
            className="min-h-[44px] w-full bg-transparent px-3 text-sm font-semibold text-ink outline-none placeholder:text-muted"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>
      </Field>

      <Field label="WhatsApp del negocio" htmlFor="biz-wa" hint="Aquí llegarán los pedidos. Incluye el código de país.">
        <Input
          id="biz-wa"
          value={whatsapp}
          onChange={(e) => setWhatsapp(e.target.value)}
          placeholder="+53 5512 3456"
          inputMode="tel"
          required
        />
      </Field>

      <Button type="submit" className="w-full" disabled={saving} data-testid="create-business">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        Crear mi negocio y armar el menú
      </Button>
    </form>
  );
}

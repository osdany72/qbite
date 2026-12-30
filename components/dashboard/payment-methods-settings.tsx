'use client';

import * as React from 'react';
import { Loader2, Save, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import type { Business, PaymentMethod, TipSettings } from '@/lib/types';


const METHOD_LABELS: Record<string, string> = {
  cash: 'Efectivo',
  transfermovil: 'Transfermóvil',
  enzona: 'EnZona',
  paypal: 'PayPal',
  stripe: 'Stripe (Payment Link)',
  mercadopago: 'MercadoPago',
  custom: 'Personalizado',
};

const METHOD_FIELDS: Record<string, Array<{ key: string; label: string; placeholder: string }>> = {
  cash: [{ key: 'instructions', label: 'Instrucciones', placeholder: 'Paga al recibir tu pedido' }],
  transfermovil: [
    { key: 'phone', label: 'Teléfono', placeholder: '+53 5xxx xxxx' },
    { key: 'name', label: 'Nombre del titular', placeholder: 'Nombre completo' },
  ],
  enzona: [
    { key: 'account_number', label: 'Número de cuenta', placeholder: '1234567890' },
    { key: 'name', label: 'Nombre del titular', placeholder: 'Nombre completo' },
  ],
  paypal: [{ key: 'paypal_me_link', label: 'Link paypal.me', placeholder: 'https://paypal.me/usuario' }],
  stripe: [{ key: 'payment_link', label: 'Payment Link de Stripe', placeholder: 'https://buy.stripe.com/...' }],
  mercadopago: [{ key: 'payment_link', label: 'Link de pago de MercadoPago', placeholder: 'https://mpago.la/...' }],
  custom: [
    { key: 'payment_url', label: 'URL de pago', placeholder: 'https://...' },
    { key: 'instructions', label: 'Instrucciones', placeholder: 'Instrucciones de pago' },
  ],
};

interface Props {
  business: Business;
  initialMethods: PaymentMethod[];
  initialTipSettings: TipSettings | null;
}

export function PaymentMethodsSettings({ business, initialMethods, initialTipSettings }: Props) {
  const [methods, setMethods] = React.useState<PaymentMethod[]>(initialMethods);
  const [tip, setTip] = React.useState<TipSettings | null>(initialTipSettings);
  const [saving, setSaving] = React.useState(false);

  const getMethod = (type: string) => methods.find((m) => m.method_type === type);

  const toggleMethod = async (type: string, enabled: boolean) => {
    setMethods((prev) => {
      const existing = prev.find((m) => m.method_type === type);
      if (existing) {
        return prev.map((m) => (m.method_type === type ? { ...m, enabled } : m));
      }
      return [...prev, {
        id: '',
        business_id: business.id,
        method_type: type as PaymentMethod['method_type'],
        enabled,
        discount_percent: 0,
        account_info: {},
        display_order: prev.length,
        created_at: '',
        updated_at: '',
      }];
    });
  };

  const updateField = (type: string, field: string, value: string | number) => {
    setMethods((prev) => prev.map((m) => {
      if (m.method_type !== type) return m;
      if (field === 'discount_percent') {
        return { ...m, discount_percent: Number(value) || 0 };
      }
      return { ...m, account_info: { ...m.account_info, [field]: value } };
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      for (const m of methods) {
        await fetch('/api/payment-methods', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            business_id: business.id,
            method_type: m.method_type,
            enabled: m.enabled,
            discount_percent: m.discount_percent,
            account_info: m.account_info,
            display_order: m.display_order,
          }),
        });
      }
      // Save tip settings
      if (tip) {
        await fetch('/api/tip-settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            business_id: business.id,
            enabled: tip.enabled,
            options: tip.options,
            custom_allowed: tip.custom_allowed,
            label: tip.label,
          }),
        });
      }
      toast.success('Métodos de pago guardados.');
    } catch {
      toast.error('Error al guardar. Inténtalo de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Wallet className="h-5 w-5" style={{ color: 'var(--m-accent-strong)' }} />
        <h2 className="text-lg font-bold">Métodos de pago</h2>
      </div>
      <p className="text-sm text-muted">
        Elige qué métodos de pago quieres ofrecer a tus clientes. No necesitas crear cuentas nuevas — solo pega los links o números que ya tengas.
      </p>

      <div className="space-y-3">
        {Object.keys(METHOD_LABELS).map((type) => {
          const m = getMethod(type);
          const enabled = m?.enabled ?? false;
          const fields = METHOD_FIELDS[type] || [];
          return (
            <div key={type} className="rounded-2xl border p-4" style={{ borderColor: 'var(--m-border)' }}>
              <div className="flex items-center justify-between">
                <span className="font-bold">{METHOD_LABELS[type]}</span>
                <Switch checked={enabled} onCheckedChange={(v) => toggleMethod(type, v)} />
              </div>
              {enabled && (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <Label className="text-xs">Descuento (%)</Label>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={m?.discount_percent ?? 0}
                      onChange={(e) => updateField(type, 'discount_percent', e.target.value)}
                      className="w-20"
                    />
                  </div>
                  {fields.map((f) => (
                    <div key={f.key}>
                      <Label className="text-xs">{f.label}</Label>
                      <Input
                        value={String(m?.account_info?.[f.key] ?? '')}
                        onChange={(e) => updateField(type, f.key, e.target.value)}
                        placeholder={f.placeholder}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Propina */}
      <div className="rounded-2xl border p-4" style={{ borderColor: 'var(--m-border)' }}>
        <div className="flex items-center justify-between">
          <span className="font-bold">Propina en el checkout</span>
          <Switch
            checked={tip?.enabled ?? false}
            onCheckedChange={(v) => setTip((prev) => prev ? { ...prev, enabled: v } : {
              id: '', business_id: business.id, enabled: v, options: [0, 5, 10, 15, 20], custom_allowed: true, label: '¿Deseas dejar propina?', created_at: '', updated_at: '',
            })}
          />
        </div>
        {tip?.enabled && (
          <div className="mt-3 space-y-2">
            <Label className="text-xs">Opciones de % (separadas por coma)</Label>
            <Input
              value={(tip.options || []).join(', ')}
              onChange={(e) => {
                const opts = e.target.value.split(',').map((s) => Number(s.trim())).filter((n) => !isNaN(n) && n >= 0);
                setTip((prev) => prev ? { ...prev, options: opts } : null);
              }}
              placeholder="0, 5, 10, 15, 20"
            />
            <div className="flex items-center gap-2">
              <Switch
                checked={tip?.custom_allowed ?? true}
                onCheckedChange={(v) => setTip((prev) => prev ? { ...prev, custom_allowed: v } : null)}
              />
              <Label className="text-xs">Permitir % personalizado</Label>
            </div>
            <div>
              <Label className="text-xs">Texto del botón</Label>
              <Input
                value={tip?.label ?? '¿Deseas dejar propina?'}
                onChange={(e) => setTip((prev) => prev ? { ...prev, label: e.target.value } : null)}
                placeholder="¿Deseas dejar propina?"
              />
            </div>
          </div>
        )}
      </div>

      <Button onClick={handleSave} disabled={saving} className="w-full">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {saving ? 'Guardando…' : 'Guardar métodos de pago'}
      </Button>
    </div>
  );
}
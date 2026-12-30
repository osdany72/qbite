import { redirect } from 'next/navigation';
import { SettingsForm } from '@/components/dashboard/settings-form';
import { PaymentMethodsSettings } from '@/components/dashboard/payment-methods-settings';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { can, effectivePlan } from '@/lib/plans';

export const metadata = { title: 'Ajustes' };
export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/settings');
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) redirect('/onboarding');

  const plan = effectivePlan(business);
  const [paymentMethods, tipSettings] = await Promise.all([
    store.listPaymentMethods(business.id),
    store.getTipSettings(business.id),
  ]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="section-label">Configuración</p>
        <h1 className="mt-1 font-display text-3xl tracking-tight text-ink sm:text-4xl">Ajustes de tu negocio</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Datos de contacto, entrega, monedas, horario y apariencia de tu menú. Los cambios se reflejan al instante en tu link público.
        </p>
      </div>
      <SettingsForm
        business={business}
        flags={{
          hours: can('hours', plan),
          brandCustom: can('brand_custom', plan),
          customDomain: can('custom_domain', plan),
          pdfReports: can('pdf_reports', plan),
        }}
      />
      <PaymentMethodsSettings
        business={business}
        initialMethods={paymentMethods}
        initialTipSettings={tipSettings}
      />
    </div>
  );
}

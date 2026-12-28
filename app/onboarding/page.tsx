import { redirect } from 'next/navigation';
import { OnboardingForm } from '@/components/onboarding-form';
import { Logo } from '@/components/site-header';
import { ThemeToggle } from '@/components/theme-provider';
import { requireUser } from '@/lib/auth';
import { getStore } from '@/lib/data';

export const metadata = { title: 'Crea tu negocio' };
export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  const user = await requireUser('/onboarding');
  const store = getStore();
  const business = await store.getBusinessForUser(user.id).catch(() => null);
  if (business) redirect('/dashboard');

  return (
    <div className="min-h-screen bg-paper">
      <header className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="mx-auto grid max-w-6xl gap-10 px-5 py-8 lg:grid-cols-[.9fr_1fr] lg:py-16">
        <div className="lg:pt-6">
          <p className="section-label">Primer paso</p>
          <h1 className="mt-3 font-display text-4xl leading-[1.06] tracking-[-0.03em] text-ink sm:text-5xl">
            Cuéntanos de tu negocio para crear tu menú.
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-2">
            Con estos tres datos creamos tu panel y tu link público. Después agregas secciones, productos y fotos; puedes publicarlo cuando esté listo.
          </p>
          <div className="mt-8 rounded-2xl border border-line bg-card p-5 text-sm text-ink-2">
            <p className="font-extrabold text-ink">¿Qué incluye el plan Free?</p>
            <p className="mt-1 leading-relaxed">1 menú, hasta 10 productos, link público, pedidos por WhatsApp y QR básico. Sin tarjeta.</p>
          </div>
        </div>
        <div className="rounded-[28px] border border-line bg-card p-6 shadow-soft sm:p-8">
          <OnboardingForm defaultWhatsapp="" />
        </div>
      </main>
    </div>
  );
}

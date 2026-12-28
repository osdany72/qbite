import Link from 'next/link';
import { redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { Download, ExternalLink, LockKeyhole, QrCode, Share2, Smartphone, Utensils } from 'lucide-react';
import { CopyButton } from '@/components/dashboard/overview-widgets';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { appUrl } from '@/lib/env';
import { can, effectivePlan } from '@/lib/plans';
import { waLink } from '@/lib/utils';

export const metadata = { title: 'QR y link' };

export default async function QrPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/qr');
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) redirect('/onboarding');

  const plan = effectivePlan(business);
  const canPng = can('qr_png', plan);
  const url = `${appUrl()}/m/${business.slug}`;
  const qrDark = business.brand_color || '#1E1410';
  const qrDataUrl = await QRCode.toDataURL(url, {
    width: 900,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: { dark: qrDark, light: '#FFFFFF' },
  });
  const shareText = `Mira el menú de ${business.name} y haz tu pedido aquí: ${url}`;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="section-label">Comparte</p>
        <h1 className="mt-1 font-display text-3xl tracking-tight text-ink sm:text-4xl">Tu QR y tu link</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Imprime el QR y ponlo en tus mesas o mostrador. Siempre lleva a tu menú actualizado: si cambias precios o fotos, el QR sigue funcionando.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[.95fr_1.05fr]">
        {/* QR */}
        <div className="rounded-[28px] border border-line bg-card p-5 sm:p-7">
          <div className="mx-auto max-w-[340px]">
            <div className="rounded-3xl border border-line bg-white p-5 shadow-soft" data-testid="qr-card">
              <div className="flex items-center justify-between gap-2 pb-3">
                <span className="flex items-center gap-2 text-sm font-black tracking-tight text-neutral-900">
                  <span
                    className="grid h-7 w-7 place-items-center rounded-lg text-xs font-black text-white"
                    style={{ backgroundColor: qrDark }}
                    aria-hidden
                  >
                    {business.name.trim().charAt(0).toUpperCase()}
                  </span>
                  {business.name}
                </span>
                <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-neutral-500">
                  Menú digital
                </span>
              </div>
              <img src={qrDataUrl} alt={`Código QR del menú de ${business.name}`} width={600} height={600} className="h-auto w-full rounded-xl" />
              <div className="mt-3 text-center">
                <p className="text-[15px] font-black text-neutral-900">Escanea y haz tu pedido</p>
                <p className="mt-0.5 break-all text-xs font-semibold text-neutral-500">/m/{business.slug}</p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            {canPng ? (
              <a href={qrDataUrl} download={`qr-${business.slug}.png`} className="btn-primary" data-testid="download-qr">
                <Download className="h-4 w-4" aria-hidden /> Descargar QR en PNG
              </a>
            ) : (
              <Link href="/dashboard/plan?plan=normal&billing=monthly" className="btn-primary">
                <LockKeyhole className="h-4 w-4" aria-hidden /> Descargar PNG con Normal
              </Link>
            )}
          </div>
          {!canPng && (
            <p className="mt-3 text-center text-xs leading-relaxed text-muted">
              En el plan Free puedes mostrar el QR en pantalla. Con Normal o Premium lo descargas en PNG de alta resolución para imprimir.
            </p>
          )}
          {business.custom_domain && (
            <p className="mt-4 rounded-xl border border-line bg-paper px-3 py-2 text-center text-xs text-muted">
              Dominio personalizado configurado: <strong className="text-ink">{business.custom_domain}</strong>. El QR sigue apuntando a tu link de Qbite.
            </p>
          )}
        </div>

        {/* Link y opciones */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-line bg-card p-5">
            <h2 className="font-display text-xl text-ink">Tu link público</h2>
            <p className="mt-1 text-sm text-muted">Compártelo en WhatsApp, Instagram, Google Maps o tu biografía.</p>
            <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-line bg-paper p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <span className="truncate font-mono text-sm font-bold text-ink" data-testid="qr-url">
                {url}
              </span>
              <CopyButton text={url} />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={waLink('', shareText)} target="_blank" rel="noreferrer" className="btn-primary btn-sm">
                <Share2 className="h-4 w-4" aria-hidden /> Compartir por WhatsApp
              </a>
              <a href={url} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
                Abrir mi menú <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-card p-5">
            <h2 className="font-display text-xl text-ink">Ideas para usarlo</h2>
            <ul className="mt-3 space-y-3 text-sm text-ink-2">
              <li className="flex gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                  <Utensils className="h-4 w-4" aria-hidden />
                </span>
                <span>
                  <strong className="block text-ink">En las mesas del local</strong>
                  Pega el QR en un soporte junto a la frase &quot;Escanea para ver el menú y pedir&quot;.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                  <QrCode className="h-4 w-4" aria-hidden />
                </span>
                <span>
                  <strong className="block text-ink">En el mostrador o la caja</strong>
                  Ideal para pedidos para llevar y para que conozcan tus promociones.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                  <Smartphone className="h-4 w-4" aria-hidden />
                </span>
                <span>
                  <strong className="block text-ink">En redes y estados de WhatsApp</strong>
                  Publica el link en tu perfil y envíalo a tus clientes frecuentes. Se actualiza solo.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-line bg-sand/50 p-5 text-sm leading-relaxed text-ink-2">
            <strong className="text-ink">Consejo:</strong> antes de imprimir, abre tu menú en el móvil y revisa que los precios, fotos y tu WhatsApp estén correctos. Si cambias el link (slug) en Ajustes, tendrás que descargar un QR nuevo.
          </div>
        </div>
      </div>
    </div>
  );
}

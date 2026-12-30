'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Link2, Loader2, MessageCircle, QrCode, Sparkles } from 'lucide-react';

const PRESETS = [
  { label: 'Saludo', text: 'Hola, me gustaría hacer un pedido.' },
  { label: 'Menú', text: 'Hola, ¿me envías el menú por favor?' },
  { label: 'Reserva', text: 'Hola, quiero reservar una mesa.' },
  { label: 'Consulta', text: 'Hola, tengo una consulta sobre sus productos.' },
];

function normalizePhone(raw: string): { phone: string } | { error: string } {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return { error: 'Escribe tu número de WhatsApp con código de país.' };
  if (digits.length < 8) return { error: 'El número parece incompleto. Incluye el código de país (ej. 53 para Cuba, 1 para EE. UU.).' };
  if (digits.length > 15) return { error: 'El número es demasiado largo. Revisa que no haya duplicados.' };
  return { phone: digits };
}

function buildLink(phone: string, message: string): string {
  const base = `https://wa.me/${phone}`;
  const trimmed = message.trim();
  if (!trimmed) return base;
  return `${base}?text=${encodeURIComponent(trimmed)}`;
}

export function WhatsAppLinkGenerator() {
  const [phone, setPhone] = useState('5351390291');
  const [message, setMessage] = useState(PRESETS[0].text);
  const [copied, setCopied] = useState(false);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const seq = useRef(0);

  const normalized = useMemo(() => normalizePhone(phone), [phone]);
  const link = useMemo(() => {
    if ('error' in normalized) return null;
    return buildLink(normalized.phone, message);
  }, [normalized, message]);

  useEffect(() => {
    if (!link) {
      setDataUrl(null);
      return;
    }
    const id = ++seq.current;
    const timer = window.setTimeout(async () => {
      try {
        const mod = await import('qrcode');
        const QRCode = mod.default ?? mod;
        const next = await QRCode.toDataURL(link, {
          width: 512,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: { dark: '#1F1A17', light: '#FFFFFF' },
        });
        if (seq.current === id) setDataUrl(next);
      } catch {
        if (seq.current === id) setDataUrl(null);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [link]);

  async function handleCopy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* portapapeles no disponible */
    }
  }

  const error = 'error' in normalized ? normalized.error : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-8" data-testid="wa-link-generator">
      <div className="rounded-[28px] border border-line bg-card p-5 shadow-sm sm:p-7">
        <div>
          <label htmlFor="wa-phone" className="label">
            Tu número de WhatsApp (con código de país)
          </label>
          <div className="relative mt-2">
            <MessageCircle className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              id="wa-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              spellCheck={false}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="5351390291"
              className="input pl-11"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'wa-phone-error' : 'wa-phone-hint'}
            />
          </div>
          {error ? (
            <p id="wa-phone-error" role="alert" className="mt-2 flex items-start gap-1.5 text-xs font-bold text-brand">
              {error}
            </p>
          ) : (
            <p id="wa-phone-hint" className="hint mt-2">
              Sin el signo + ni espacios. Ejemplo: 5351390291 (Cuba), 13051234567 (EE. UU.), 34612345678 (España).
            </p>
          )}
        </div>

        <div className="mt-7">
          <label htmlFor="wa-message" className="label">
            Mensaje inicial (opcional)
          </label>
          <textarea
            id="wa-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            maxLength={300}
            placeholder="Hola, me gustaría hacer un pedido."
            className="textarea mt-2"
            aria-describedby="wa-message-hint"
          />
          <p id="wa-message-hint" className="hint mt-2">
            Se abrirá preescrito en el chat del cliente. Máximo 300 caracteres.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setMessage(p.text)}
                className="chip text-xs font-bold transition-colors hover:border-accent/50 hover:text-accent"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!link}
            className="btn-primary btn-lg"
            data-testid="wa-copy"
          >
            {copied ? <Check className="h-4 w-4 text-green-dark" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? 'Enlace copiado' : 'Copiar enlace'}
          </button>
          {link && (
            <a href={link} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-lg">
              <MessageCircle className="h-4 w-4" aria-hidden />
              Probar en WhatsApp
            </a>
          )}
        </div>
        <p className="hint mt-4">
          Gratis, sin registro. El enlace funciona en cualquier móvil o computadora con WhatsApp instalado o WhatsApp
          Web.
        </p>
      </div>

      <div className="flex flex-col">
        <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden rounded-[28px] border border-line bg-gradient-to-br from-card via-paper to-green-soft/40 p-6 shadow-sm sm:p-8">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-green-soft/70 blur-2xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-accent/10 blur-2xl" />

          <div className="relative w-full max-w-[280px] rounded-[26px] border border-line bg-white p-4 shadow-[0_24px_50px_-24px_rgba(31,26,23,0.35)]">
            <div className="flex items-center justify-between gap-2 px-1 pb-3">
              <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-ink">
                <QrCode className="h-3.5 w-3.5 text-green-dark" aria-hidden />
                Escanea y escribe
              </span>
              <span className="flex items-center gap-1 text-[10px] font-extrabold text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-green-dark" aria-hidden />
                WhatsApp
              </span>
            </div>
            <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-line/70 bg-white">
              {dataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={dataUrl} alt="Código QR con tu enlace de WhatsApp" className="h-full w-full object-contain p-1.5" data-testid="wa-qr-image" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-paper/60 px-6 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-green-dark" aria-hidden />
                  <p className="text-xs font-bold text-muted">Generando tu código…</p>
                </div>
              )}
            </div>
            <div className="px-1 pt-3 text-center">
              <p className="truncate text-xs font-extrabold text-ink">
                {link ? link.replace(/^https?:\/\//, '') : 'wa.me/tu-numero'}
              </p>
              <p className="mt-0.5 text-[10px] font-semibold text-muted">PNG listo para imprimir o compartir</p>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-line bg-card px-4 py-3 text-xs leading-relaxed text-ink-2">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" aria-hidden />
            <p>
              <strong className="font-extrabold text-ink">Úsalo en todos lados:</strong> pon este QR en tus redes,
              tu bio de Instagram, tu carta impresa o tu firma de email para que te escriban con un solo toque.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

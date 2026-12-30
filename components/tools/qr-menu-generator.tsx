'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Link2, Loader2, QrCode, RefreshCw, TriangleAlert } from 'lucide-react';

const DEMO_URL = 'https://qbite.qbitehq.workers.dev/m/demo';

const COLORS = [
  { name: 'Tinta', value: '#1F1A17' },
  { name: 'Qbite', value: '#C93C16' },
  { name: 'Verde', value: '#1E7A46' },
  { name: 'Azul', value: '#1D4ED8' },
  { name: 'Negro', value: '#000000' },
];

const SIZES = [
  { label: '512 px', value: 512, hint: 'Redes y pantalla' },
  { label: '1024 px', value: 1024, hint: 'Flyers y mesas' },
  { label: '2048 px', value: 2048, hint: 'Imprenta' },
];

function normalizeUrl(raw: string): { url: string } | { error: string } {
  const value = raw.trim();
  if (!value) return { error: 'Escribe la dirección de tu menú para generar el QR.' };
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const parsed = new URL(withScheme);
    if (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost') {
      return { error: 'Revisa la dirección: parece que falta el dominio (por ejemplo, tubistro.com/menu).' };
    }
    return { url: parsed.toString() };
  } catch {
    return { error: 'Esa dirección no es válida. Escríbela así: https://tubistro.com/menu' };
  }
}

export function QrMenuGenerator() {
  const [url, setUrl] = useState(DEMO_URL);
  const [color, setColor] = useState(COLORS[0].value);
  const [size, setSize] = useState(1024);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const seq = useRef(0);

  const normalized = useMemo(() => normalizeUrl(url), [url]);
  const isDemo = normalized && 'url' in normalized && normalized.url.replace(/\/$/, '') === DEMO_URL;

  useEffect(() => {
    if ('error' in normalized) {
      setError(normalized.error);
      setDataUrl(null);
      setGenerating(false);
      return;
    }
    const id = ++seq.current;
    setError(null);
    setGenerating(true);
    const timer = window.setTimeout(async () => {
      try {
        const mod = await import('qrcode');
        const QRCode = mod.default ?? mod;
        const next = await QRCode.toDataURL(normalized.url, {
          width: size,
          margin: 2,
          errorCorrectionLevel: 'M',
          color: { dark: color, light: '#FFFFFF' },
        });
        if (seq.current === id) {
          setDataUrl(next);
          setGenerating(false);
        }
      } catch {
        if (seq.current === id) {
          setError('No se pudo generar el QR. Inténtalo de nuevo con otra dirección.');
          setDataUrl(null);
          setGenerating(false);
        }
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [normalized, color, size]);

  const fileName = useMemo(() => {
    if (normalized && 'url' in normalized) {
      try {
        const host = new URL(normalized.url).hostname.replace(/^www\./, '').replace(/[^a-z0-9]+/gi, '-');
        return `qr-menu-${host || 'qbite'}.png`;
      } catch {
        /* usa el nombre por defecto */
      }
    }
    return 'qr-menu-qbite.png';
  }, [normalized]);

  async function handleDownload() {
    if (!dataUrl) return;
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {
      window.open(dataUrl, '_blank', 'noopener');
    }
  }

  async function handleCopy() {
    if (!normalized || 'error' in normalized) return;
    try {
      await navigator.clipboard.writeText(normalized.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* portapapeles no disponible */
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-8" data-testid="qr-generator">
      {/* Controles */}
      <div className="rounded-[28px] border border-line bg-card p-5 shadow-sm sm:p-7">
        <div>
          <label htmlFor="qr-url" className="label">
            Dirección de tu menú o carta
          </label>
          <div className="relative mt-2">
            <Link2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              id="qr-url"
              type="url"
              inputMode="url"
              autoComplete="url"
              spellCheck={false}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://tubistro.com/menu"
              className="input pl-11"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'qr-url-error' : 'qr-url-hint'}
            />
          </div>
          {error ? (
            <p id="qr-url-error" role="alert" className="mt-2 flex items-start gap-1.5 text-xs font-bold text-brand">
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              {error}
            </p>
          ) : (
            <p id="qr-url-hint" className="hint mt-2">
              Pega el enlace de tu menú, tu carta en PDF o tu página. El QR abrirá exactamente esa dirección.
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setUrl(DEMO_URL)}
              className="chip text-xs font-bold transition-colors hover:border-accent/50 hover:text-accent"
            >
              Probar con el menú demo
            </button>
            <button
              type="button"
              onClick={() => setUrl('https://qbite.qbitehq.workers.dev/m/pizzeria-bella-napoli')}
              className="chip text-xs font-bold transition-colors hover:border-accent/50 hover:text-accent"
            >
              QR de una pizzería
            </button>
          </div>
        </div>

        <div className="mt-7">
          <p className="label">Color del código</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setColor(c.value)}
                aria-pressed={color.toLowerCase() === c.value.toLowerCase()}
                aria-label={`Color ${c.name}`}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-extrabold transition-all ${
                  color.toLowerCase() === c.value.toLowerCase()
                    ? 'border-ink bg-paper text-ink shadow-sm'
                    : 'border-line text-ink-2 hover:border-accent/40'
                }`}
              >
                <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: c.value }} aria-hidden />
                {c.name}
              </button>
            ))}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-dashed border-line px-3 py-2 text-xs font-extrabold text-ink-2 transition-colors hover:border-accent/40">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
                aria-label="Elegir otro color"
              />
              Otro
            </label>
          </div>
          <p className="hint mt-2">Usa un color oscuro sobre fondo blanco para que cualquier cámara lo lea sin esfuerzo.</p>
        </div>

        <div className="mt-7">
          <p className="label">Tamaño de descarga</p>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
            {SIZES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setSize(s.value)}
                aria-pressed={size === s.value}
                className={`rounded-2xl border px-4 py-3 text-left transition-all ${
                  size === s.value
                    ? 'border-accent bg-accent-soft/60 shadow-sm'
                    : 'border-line bg-card hover:border-accent/40'
                }`}
              >
                <span className="block text-sm font-black text-ink">{s.label}</span>
                <span className="mt-0.5 block text-[11px] font-semibold text-muted">{s.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!dataUrl || generating}
            className="btn-primary btn-lg"
            data-testid="qr-download"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
            Descargar PNG
          </button>
          <button type="button" onClick={handleCopy} className="btn-secondary btn-lg" disabled={Boolean(error)}>
            {copied ? <Check className="h-4 w-4 text-green-dark" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? 'Enlace copiado' : 'Copiar enlace'}
          </button>
        </div>
        <p className="hint mt-4">
          Gratis, sin registro y sin marca de agua. El QR es tuyo para siempre, aunque cambies de plan o de menú.
        </p>
      </div>

      {/* Vista previa */}
      <div className="flex flex-col">
        <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden rounded-[28px] border border-line bg-gradient-to-br from-card via-paper to-accent-soft/50 p-6 shadow-sm sm:p-8">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gold-soft/70 blur-2xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-accent/10 blur-2xl" />

          <div className="relative w-full max-w-[300px] rounded-[26px] border border-line bg-white p-4 shadow-[0_24px_50px_-24px_rgba(31,26,23,0.35)]">
            <div className="flex items-center justify-between gap-2 px-1 pb-3">
              <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-ink">
                <QrCode className="h-3.5 w-3.5 text-accent" aria-hidden />
                Escanea el menú
              </span>
              <span className="flex items-center gap-1 text-[10px] font-extrabold text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-green-dark" aria-hidden />
                Cámara del móvil
              </span>
            </div>
            <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-line/70 bg-white">
              {dataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={dataUrl}
                  alt="Código QR generado para tu menú"
                  className="h-full w-full object-contain p-1.5"
                  data-testid="qr-image"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-paper/60 px-6 text-center">
                  {generating ? (
                    <Loader2 className="h-7 w-7 animate-spin text-accent" aria-hidden />
                  ) : (
                    <QrCode className="h-8 w-8 text-muted" aria-hidden />
                  )}
                  <p className="text-xs font-bold text-muted">
                    {generating ? 'Generando tu código…' : 'Escribe una dirección válida para ver tu QR aquí.'}
                  </p>
                </div>
              )}
              {generating && dataUrl && (
                <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 shadow-sm">
                  <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden />
                </span>
              )}
            </div>
            <div className="px-1 pt-3 text-center">
              <p className="truncate text-xs font-extrabold text-ink">
                {normalized && 'url' in normalized ? normalized.url.replace(/^https?:\/\//, '') : 'tu-menú.com'}
              </p>
              <p className="mt-0.5 text-[10px] font-semibold text-muted">
                {SIZES.find((s) => s.value === size)?.label} · PNG listo para imprimir
              </p>
            </div>
          </div>

          {isDemo && (
            <p className="relative mt-4 max-w-[300px] rounded-2xl border border-accent/20 bg-card/90 px-4 py-2.5 text-center text-[11px] font-semibold leading-relaxed text-ink-2">
              Este es un QR de ejemplo que abre el menú demo de Qbite. Cambia la dirección por la de tu carta para
              descargar el tuyo.
            </p>
          )}
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-line bg-card px-4 py-3 text-xs leading-relaxed text-ink-2">
          <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-green-dark" aria-hidden />
          <p>
            <strong className="font-extrabold text-ink">Tu QR nunca cambia.</strong> Si editas tu menú en Qbite, el
            mismo código muestra los precios y platos actualizados.
          </p>
        </div>
      </div>
    </div>
  );
}

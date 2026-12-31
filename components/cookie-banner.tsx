'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const KEY = 'qbite_cookie_consent';

export function CookieBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch {
      setShow(true);
    }
  }, []);

  if (!show) return null;

  return (
    <div
      role="dialog"
      aria-label="Aviso de cookies"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-card/95 px-5 py-4 shadow-lg backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-ink-2">
          Usamos cookies esenciales para que la app funcione (sesión, tema). No usamos cookies de publicidad de terceros.
          Más info en{' '}
          <Link href="/legal/privacidad" className="font-bold text-accent underline">
            Privacidad
          </Link>
          .
        </p>
        <button
          type="button"
          onClick={() => {
            try {
              localStorage.setItem(KEY, '1');
            } catch {
              /* ignore */
            }
            setShow(false);
          }}
          className="btn-primary btn-sm shrink-0"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}

import { NextRequest } from 'next/server';

/**
 * Verifica que el origen de la petición coincida con la app (protección CSRF básica).
 * En producción, solo acepta requests del mismo origen o de la URL pública de la app.
 */
export function verifyOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  const referer = req.headers.get('referer');
  const host = req.headers.get('host');

  // En desarrollo local, permitir todo.
  if (process.env.NODE_ENV !== 'production') return true;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || '';
  const allowedOrigins = new Set<string>();
  if (appUrl) allowedOrigins.add(new URL(appUrl).origin);
  if (host) allowedOrigins.add(`https://${host}`);
  if (host) allowedOrigins.add(`http://${host}`);

  // Si no hay origin ni referer, rechazar (request directo sin navegador).
  if (!origin && !referer) return false;

  if (origin && allowedOrigins.has(origin)) return true;
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (allowedOrigins.has(refOrigin)) return true;
    } catch {
      // referer malformado
    }
  }
  return false;
}

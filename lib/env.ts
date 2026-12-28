/**
 * Lectura de variables de entorno en el servidor.
 *
 * Next.js incrusta `process.env.NEXT_PUBLIC_*` en el bundle al compilar. Para que
 * el mismo build funcione en local, tests y producción (Cloudflare / Vercel) sin
 * reconstruir, el servidor lee las variables por índice en tiempo de ejecución.
 * En el navegador se siguen usando las variables `NEXT_PUBLIC_*` incrustadas
 * (ver lib/supabase/browser.ts).
 */
function readEnv(name: string): string | undefined {
  const env = process.env as Record<string, string | undefined>;
  const value = env[name];
  return value && value.length > 0 ? value : undefined;
}

export function supabaseUrl() {
  return readEnv('NEXT_PUBLIC_SUPABASE_URL');
}

export function supabaseAnonKey() {
  return readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY');
}

export function supabaseServiceRoleKey() {
  return readEnv('SUPABASE_SERVICE_ROLE_KEY');
}

export function isSupabaseConfigured() {
  return Boolean(supabaseUrl() && supabaseAnonKey());
}

export function hasServiceRole() {
  return Boolean(supabaseUrl() && supabaseServiceRoleKey());
}

export function appUrl() {
  return (readEnv('NEXT_PUBLIC_APP_URL') || 'http://localhost:4173').replace(/\/$/, '');
}

export function isProductionDeploy() {
  return process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
}

/** Entorno de ejecución: true si estamos en producción (build de next start / Workers / Pages). */
export function isProdBuild() {
  return process.env.NODE_ENV === 'production';
}

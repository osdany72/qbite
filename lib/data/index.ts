import 'server-only';
import { isSupabaseConfigured, hasServiceRole } from '../env';
import type { DataStore } from '../store';
import { localStore } from './local';
import { supabaseStore } from './supabase';

/**
 * Store de datos del servidor.
 * - Con Supabase configurado (URL + anon key + service role) usa Postgres vía service role
 *   (todas las rutas/servers actions validan la sesión y la propiedad antes de escribir).
 * - Sin Supabase (desarrollo local / tests) usa un archivo JSON en .data/qbite.json.
 */
export function getStore(): DataStore {
  if (isSupabaseConfigured() && hasServiceRole()) return supabaseStore;
  return localStore;
}

export function isLocalMode() {
  return !(isSupabaseConfigured() && hasServiceRole());
}

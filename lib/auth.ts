import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured, hasServiceRole } from './env';
import { createServerSupabase } from './supabase/server';

export const DEMO_COOKIE = 'qbite_demo';
export const DEMO_OWNER_ID = 'demo-user';
export const DEMO_EMAIL = 'demo@qbite.local';

export interface AuthUser {
  id: string;
  email: string;
  isDemo?: boolean;
}

/** Modo local/demo: sin Supabase configurado (o sin service role) se usa el store JSON. */
export function isLocalMode() {
  return !(isSupabaseConfigured() && hasServiceRole());
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!isLocalMode()) {
    try {
      const supabase = await createServerSupabase();
      const { data } = await supabase.auth.getUser();
      const u = data.user;
      if (!u) return null;
      return { id: u.id, email: u.email ?? '' };
    } catch {
      return null;
    }
  }
  const cookieStore = await cookies();
  if (cookieStore.get(DEMO_COOKIE)?.value === '1') {
    return { id: DEMO_OWNER_ID, email: DEMO_EMAIL, isDemo: true };
  }
  return null;
}

export async function requireUser(nextPath?: string): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ''}`);
  }
  return user;
}

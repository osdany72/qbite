import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { isSupabaseConfigured } from '@/lib/env';

export async function middleware(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const path = request.nextUrl.pathname;

  // Captura de código de referido (sobrevive al flujo de magic link).
  const ref = request.nextUrl.searchParams.get('ref');
  if (ref) {
    response.cookies.set('qbite_ref', ref, { maxAge: 60 * 60 * 24 * 7, path: '/', sameSite: 'lax' });
  }

  if (path.startsWith('/dashboard')) {
    const supabaseConfigured = isSupabaseConfigured();
    const authed = supabaseConfigured ? Boolean(user) : request.cookies.get('qbite_demo')?.value === '1';
    if (!authed) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.search = '';
      url.searchParams.set('next', path);
      if (ref) url.searchParams.set('ref', ref);
      return NextResponse.redirect(url);
    }
  }
  return response;
}

export const config = {
  matcher: ['/dashboard/:path*', '/onboarding', '/login'],
};

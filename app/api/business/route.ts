import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { normalizePhone, slugify } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const RESERVED = new Set(['demo', 'api', 'admin', 'login', 'dashboard', 'm', 'www', 'app', 'soporte', 'legal', 'auth', 'onboarding']);

/** Crea el negocio del usuario recién registrado + su menú principal. */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Inicia sesión para continuar.' }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { name?: string; slug?: string; whatsapp?: string } | null;
  const name = String(body?.name ?? '').trim().slice(0, 80);
  const slug = slugify(String(body?.slug ?? ''));
  const whatsapp = String(body?.whatsapp ?? '').trim().slice(0, 30);

  if (name.length < 2) return NextResponse.json({ ok: false, error: 'Escribe el nombre de tu negocio.' }, { status: 400 });
  if (slug.length < 3 || slug.length > 60) {
    return NextResponse.json({ ok: false, error: 'El link debe tener entre 3 y 60 caracteres (letras, números y guiones).' }, { status: 400 });
  }
  if (RESERVED.has(slug)) {
    return NextResponse.json({ ok: false, error: 'Ese link está reservado. Elige otro.' }, { status: 400 });
  }
  if (normalizePhone(whatsapp).length < 8) {
    return NextResponse.json({ ok: false, error: 'Escribe tu WhatsApp con código de país.' }, { status: 400 });
  }

  const store = getStore();
  try {
    const existing = await store.getBusinessForUser(user.id);
    if (existing) return NextResponse.json({ ok: false, error: 'Ya tienes un negocio creado.' }, { status: 409 });

    const taken = await store.getBusinessBySlug(slug);
    if (taken) return NextResponse.json({ ok: false, error: 'Ese link ya está en uso. Prueba con otro.' }, { status: 409 });

    const business = await store.createBusiness({
      owner_id: user.id,
      name,
      slug,
      whatsapp,
      published: true,
    });
    await store.createMenu({ business_id: business.id, name: 'Carta principal', position: 0, is_active: true });
    return NextResponse.json({ ok: true, businessId: business.id, slug: business.slug });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/duplicate|unique|23505/i.test(message)) {
      return NextResponse.json({ ok: false, error: 'Ese link ya está en uso. Prueba con otro.' }, { status: 409 });
    }
    console.error('[business] create failed', err);
    return NextResponse.json({ ok: false, error: 'No se pudo crear tu negocio. Inténtalo de nuevo.' }, { status: 500 });
  }
}

import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, isLocalMode } from '@/lib/auth';
import { adminClient } from '@/lib/supabase/admin';
import { verifyOrigin } from '@/lib/csrf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 2 * 1024 * 1024;
const TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

const rateMap = new Map<string, { count: number; reset: number }>();
function checkRate(ip: string, limit = 10): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.reset) {
    rateMap.set(ip, { count: 1, reset: now + 60_000 });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count++;
  return true;
}

/** Sube una imagen (producto/logo) al bucket menu-images de Supabase Storage. */
export async function POST(req: NextRequest) {
  if (!verifyOrigin(req)) return NextResponse.json({ ok: false, error: 'Origen no permitido.' }, { status: 403 });
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (!checkRate(ip)) return NextResponse.json({ ok: false, error: 'Demasiadas solicitudes. Espera un momento.' }, { status: 429 });

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: 'No se recibió ninguna imagen.' }, { status: 400 });
  }
  const ext = TYPES[file.type];
  if (!ext) {
    return NextResponse.json({ ok: false, error: 'Formato no permitido. Usa PNG, JPG o WebP.' }, { status: 400 });
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length === 0) {
    return NextResponse.json({ ok: false, error: 'La imagen está vacía.' }, { status: 400 });
  }
  if (buffer.length > MAX_BYTES) {
    return NextResponse.json({ ok: false, error: 'La imagen supera los 2 MB.' }, { status: 400 });
  }

  if (isLocalMode()) {
    return NextResponse.json({ ok: true, url: `data:${file.type};base64,${buffer.toString('base64')}` });
  }

  try {
    const db = adminClient();
    const path = `${user.id}/${randomUUID()}.${ext}`;
    const { error } = await db.storage.from('menu-images').upload(path, buffer, {
      contentType: file.type,
      upsert: false,
      cacheControl: '31536000',
    });
    if (error) {
      console.error('[upload] storage error', error.message);
      return NextResponse.json({ ok: false, error: 'No se pudo subir la imagen.' }, { status: 500 });
    }
    const { data } = db.storage.from('menu-images').getPublicUrl(path);
    return NextResponse.json({ ok: true, url: data.publicUrl });
  } catch (err) {
    console.error('[upload] failed', err);
    return NextResponse.json({ ok: false, error: 'No se pudo subir la imagen.' }, { status: 500 });
  }
}
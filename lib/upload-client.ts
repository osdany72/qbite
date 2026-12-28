export async function uploadImageFile(file: File): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const fd = new FormData();
  fd.append('file', file);
  try {
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; url?: string; error?: string } | null;
    if (!res.ok || !data?.ok || !data.url) {
      return { ok: false, error: data?.error ?? 'No se pudo subir la imagen.' };
    }
    return { ok: true, url: data.url };
  } catch {
    return { ok: false, error: 'Error de conexión al subir la imagen.' };
  }
}

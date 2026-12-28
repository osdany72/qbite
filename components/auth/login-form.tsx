'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, MailCheck, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getBrowserSupabase } from '@/lib/supabase/browser';

export function LoginForm({ next, localMode, initialError }: { next: string; localMode: boolean; initialError?: string }) {
  const router = useRouter();
  const [email, setEmail] = React.useState('');
  const [status, setStatus] = React.useState<'idle' | 'sending' | 'sent' | 'demo'>('idle');

  React.useEffect(() => {
    if (initialError === 'auth') {
      toast.error('El enlace de acceso venció o no es válido. Solicita uno nuevo.');
    }
  }, [initialError]);

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      toast.error('Escribe un correo válido.');
      return;
    }
    const supabase = getBrowserSupabase();
    if (!supabase) {
      toast.error('Supabase no está configurado en este entorno.');
      return;
    }
    setStatus('sending');
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next || '/dashboard')}`;
    const { error } = await supabase.auth.signInWithOtp({
      email: clean,
      options: { emailRedirectTo: redirectTo, shouldCreateUser: true },
    });
    if (error) {
      console.error('[login] signInWithOtp error', error.message);
      toast.error('No pudimos enviar el enlace. Espera un momento e inténtalo de nuevo.');
      setStatus('idle');
      return;
    }
    setStatus('sent');
  }

  async function handleDemo() {
    setStatus('demo');
    try {
      const res = await fetch('/api/demo-login', { method: 'POST' });
      if (!res.ok) throw new Error('demo login failed');
      router.push(next || '/dashboard');
      router.refresh();
    } catch {
      toast.error('No se pudo iniciar el modo demostración.');
      setStatus('idle');
    }
  }

  if (status === 'sent') {
    return (
      <div className="text-center" data-testid="magic-link-sent">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-green-soft text-green-dark">
          <MailCheck className="h-7 w-7" aria-hidden />
        </span>
        <h2 className="mt-4 font-display text-2xl text-ink">Revisa tu correo</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">
          Te enviamos un enlace de acceso a <strong className="text-ink">{email}</strong>. Ábrelo desde este dispositivo para entrar a tu panel.
        </p>
        <p className="mt-3 text-xs text-muted">Si no lo ves en un par de minutos, mira en spam o promociones.</p>
        <div className="mt-6 flex flex-col gap-2">
          <Button variant="secondary" onClick={() => setStatus('idle')}>
            Usar otro correo
          </Button>
          <button type="button" onClick={handleMagicLink} className="btn-ghost btn-sm">
            Reenviar enlace
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {localMode ? (
        <div>
          <p className="rounded-xl border border-line bg-sand/60 px-4 py-3 text-sm leading-relaxed text-ink-2">
            Este entorno está en <strong>modo local</strong> (Supabase aún no está configurado). Puedes entrar al panel con el negocio de ejemplo para probar todo.
          </p>
          <Button onClick={handleDemo} disabled={status === 'demo'} className="mt-5 w-full" data-testid="demo-login">
            {status === 'demo' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
            Entrar al panel de demostración
            {status !== 'demo' && <ArrowRight className="h-4 w-4" aria-hidden />}
          </Button>
          <p className="mt-4 text-center text-xs leading-relaxed text-muted">
            En producción el acceso es con enlace mágico al correo (sin contraseñas).
          </p>
        </div>
      ) : (
        <form onSubmit={handleMagicLink} className="space-y-4">
          <div>
            <label htmlFor="email" className="label">
              Tu correo electrónico
            </label>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="tu@negocio.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={status === 'sending'}
            />
          </div>
          <Button type="submit" className="w-full" disabled={status === 'sending'} data-testid="send-magic-link">
            {status === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
            Enviarme un enlace de acceso
          </Button>
          <p className="text-center text-xs leading-relaxed text-muted">
            Sin contraseñas: te enviamos un enlace al correo y entras con un clic. Al continuar aceptas los{' '}
            <a href="/legal/terminos" className="underline hover:text-ink">
              términos
            </a>{' '}
            y la{' '}
            <a href="/legal/privacidad" className="underline hover:text-ink">
              política de privacidad
            </a>
            .
          </p>
        </form>
      )}
    </div>
  );
}

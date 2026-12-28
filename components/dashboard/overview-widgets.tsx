'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Check, Copy, Loader2, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { setPublishedAction } from '@/app/dashboard/actions';
import { cn, waLink } from '@/lib/utils';

export function CopyButton({
  text,
  label = 'Copiar link',
  className,
  variant = 'secondary',
}: {
  text: string;
  label?: string;
  className?: string;
  variant?: 'secondary' | 'primary' | 'ghost';
}) {
  const [copied, setCopied] = React.useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    toast.success('Link copiado');
    setTimeout(() => setCopied(false), 1800);
  }
  return (
    <button
      type="button"
      onClick={copy}
      className={cn(variant === 'primary' ? 'btn-primary' : variant === 'ghost' ? 'btn-ghost' : 'btn-secondary', 'btn-sm', className)}
      data-testid="copy-link"
    >
      {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      {copied ? 'Copiado' : label}
    </button>
  );
}

export function ShareMenuButton({ url, businessName }: { url: string; businessName: string }) {
  const text = `Mira el menú de ${businessName} y haz tu pedido aquí: ${url}`;
  return (
    <a href={waLink('', text).replace('wa.me/?', 'wa.me/?')} target="_blank" rel="noreferrer" className="btn-primary btn-sm">
      <Share2 className="h-4 w-4" aria-hidden />
      Compartir por WhatsApp
    </a>
  );
}

export function PublishToggle({ published, slug }: { published: boolean; slug: string }) {
  const router = useRouter();
  const [on, setOn] = React.useState(published);
  const [pending, setPending] = React.useState(false);

  React.useEffect(() => setOn(published), [published]);

  async function change(next: boolean) {
    setPending(true);
    setOn(next);
    const res = await setPublishedAction(next);
    setPending(false);
    if (!res.ok) {
      setOn(!next);
      toast.error(res.error);
      return;
    }
    toast.success(next ? 'Tu menú ya está publicado' : 'Tu menú está oculto al público');
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3">
      <Switch checked={on} onCheckedChange={change} disabled={pending} id="publish-toggle" aria-label="Publicar menú" />
      <label htmlFor="publish-toggle" className="cursor-pointer text-sm font-bold text-ink">
        {pending ? <Loader2 className="mr-1 inline h-4 w-4 animate-spin" aria-hidden /> : null}
        {on ? 'Publicado' : 'Oculto'}
      </label>
      <span className="sr-only">/m/{slug}</span>
    </div>
  );
}

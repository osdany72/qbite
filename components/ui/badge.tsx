import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide',
  {
    variants: {
      variant: {
        neutral: 'bg-sand text-ink-2',
        brand: 'bg-accent-soft text-accent',
        gold: 'bg-gold-soft text-gold-deep',
        green: 'bg-green-soft text-green-dark',
        outline: 'border border-line text-ink-2',
        red: 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-200',
      },
    },
    defaultVariants: { variant: 'neutral' },
  }
);

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

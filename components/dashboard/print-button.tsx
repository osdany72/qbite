'use client';

import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PrintButton({ label = 'Imprimir o guardar en PDF' }: { label?: string }) {
  return (
    <Button onClick={() => window.print()} data-testid="print-report">
      <Printer className="h-4 w-4" aria-hidden /> {label}
    </Button>
  );
}

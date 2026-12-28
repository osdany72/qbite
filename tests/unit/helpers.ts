import { resetLocalDb } from '@/lib/data/local';
import { productDefaults } from '@/lib/data/seed';
import type { Product } from '@/lib/types';

/** Reinicia la base local (se vuelve a sembrar el negocio demo al leer). */
export const getBusinessBySlugHelper = {
  reset: () => resetLocalDb(),
};

export function makeProduct(over: Partial<Product> & Pick<Product, 'id' | 'name' | 'price'>): Product {
  return {
    ...productDefaults(),
    business_id: 'biz-test',
    menu_id: 'menu-test',
    section_id: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...over,
  };
}

export const addMonthsIso = (d: Date, months: number) => {
  const x = new Date(d);
  x.setMonth(x.getMonth() + months);
  return x.toISOString();
};

export const addYearsIso = (d: Date, years: number) => {
  const x = new Date(d);
  x.setFullYear(x.getFullYear() + years);
  return x.toISOString();
};

import { redirect } from 'next/navigation';
import { MenuEditor } from '@/components/dashboard/menu-editor';
import { getCurrentUser } from '@/lib/auth';
import { getStore } from '@/lib/data';
import { effectivePlan, planLimits } from '@/lib/plans';

export const metadata = { title: 'Menú' };

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ menu?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const store = getStore();
  const business = await store.getBusinessForUser(user.id);
  if (!business) redirect('/onboarding');
  const sp = await searchParams;

  const [menus, sections, products] = await Promise.all([
    store.listMenus(business.id),
    store.listSections(business.id),
    store.listProducts(business.id),
  ]);
  const plan = effectivePlan(business);

  return (
    <MenuEditor
      plan={plan}
      limits={planLimits(plan)}
      menus={menus}
      sections={sections}
      products={products}
      currency={business.primary_currency}
      initialMenuId={sp.menu}
    />
  );
}

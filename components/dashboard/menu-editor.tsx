'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  FolderPlus,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  createMenuAction,
  createSectionAction,
  deleteMenuAction,
  deleteProductAction,
  deleteSectionAction,
  duplicateProductAction,
  moveProductAction,
  moveSectionAction,
  renameMenuAction,
  setActiveMenuAction,
  setProductAvailableAction,
  updateSectionAction,
} from '@/app/dashboard/actions';
import { ProductDialog } from '@/components/dashboard/product-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import type { Menu, Plan, Product, Section } from '@/lib/types';
import type { PlanLimits } from '@/lib/plans';
import { cn, money } from '@/lib/utils';

interface Props {
  plan: Plan;
  limits: PlanLimits;
  menus: Menu[];
  sections: Section[];
  products: Product[];
  currency: string;
  initialMenuId?: string;
}

interface ConfirmState {
  title: string;
  text: string;
  confirmLabel?: string;
  onConfirm: () => Promise<void>;
}

export function MenuEditor({ plan, limits, menus, sections, products, currency, initialMenuId }: Props) {
  const router = useRouter();
  const sortedMenus = React.useMemo(() => [...menus].sort((a, b) => a.position - b.position), [menus]);
  const [selectedMenuId, setSelectedMenuId] = React.useState<string>(
    initialMenuId && menus.some((m) => m.id === initialMenuId)
      ? initialMenuId
      : (sortedMenus.find((m) => m.is_active)?.id ?? sortedMenus[0]?.id ?? '')
  );

  React.useEffect(() => {
    if (!menus.some((m) => m.id === selectedMenuId)) {
      setSelectedMenuId(sortedMenus.find((m) => m.is_active)?.id ?? sortedMenus[0]?.id ?? '');
    }
  }, [menus, sortedMenus, selectedMenuId]);

  const activeMenu = sortedMenus.find((m) => m.id === selectedMenuId) ?? sortedMenus[0] ?? null;
  const menuSections = React.useMemo(
    () => sections.filter((s) => s.menu_id === activeMenu?.id).sort((a, b) => a.position - b.position),
    [sections, activeMenu?.id]
  );
  const menuProducts = React.useMemo(
    () => products.filter((p) => p.menu_id === activeMenu?.id).sort((a, b) => a.position - b.position),
    [products, activeMenu?.id]
  );
  const totalProducts = products.length;
  const atProductLimit = totalProducts >= limits.products;

  const [productDialog, setProductDialog] = React.useState<{ open: boolean; product: Product | null; sectionId: string | null }>({
    open: false,
    product: null,
    sectionId: null,
  });
  const [sectionDialog, setSectionDialog] = React.useState<{ open: boolean; section: Section | null }>({ open: false, section: null });
  const [sectionName, setSectionName] = React.useState('');
  const [sectionPrep, setSectionPrep] = React.useState('');
  const [menuDialog, setMenuDialog] = React.useState<{ open: boolean; mode: 'create' | 'rename' }>({ open: false, mode: 'create' });
  const [menuName, setMenuName] = React.useState('');
  const [confirm, setConfirm] = React.useState<ConfirmState | null>(null);
  const [busy, setBusy] = React.useState(false);

  // Reseña de Qbite por parte del dueño
  const [reviewRating, setReviewRating] = React.useState<number>(0);
  const [reviewComment, setReviewComment] = React.useState('');
  const [reviewBusy, setReviewBusy] = React.useState(false);
  const [reviewMsg, setReviewMsg] = React.useState<string | null>(null);
  async function submitReview() {
    if (reviewRating < 0.5) { setReviewMsg('Selecciona al menos 1 estrella.'); return; }
    setReviewBusy(true);
    setReviewMsg(null);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setReviewMsg((data && data.error) || 'No se pudo enviar tu reseña.');
      } else {
        setReviewMsg('¡Gracias por tu reseña!');
        setReviewComment('');
      }
    } catch {
      setReviewMsg('Error de conexión.');
    } finally {
      setReviewBusy(false);
    }
  }

  function refresh() {
    router.refresh();
  }

  async function run(action: () => Promise<{ ok: boolean; error?: string }>, successMsg?: string) {
    setBusy(true);
    const res = await action();
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error ?? 'No se pudo completar la acción.');
      return false;
    }
    if (successMsg) toast.success(successMsg);
    refresh();
    return true;
  }

  function openCreateProduct(sectionId: string | null) {
    if (atProductLimit) {
      toast.error(`Tu plan permite hasta ${limits.products} productos. Pasa a un plan superior para agregar más.`);
      return;
    }
    setProductDialog({ open: true, product: null, sectionId });
  }

  function openCreateSection() {
    setSectionName('');
    setSectionPrep('');
    setSectionDialog({ open: true, section: null });
  }

  function openEditSection(section: Section) {
    setSectionName(section.name);
    setSectionPrep(section.prep_time ?? '');
    setSectionDialog({ open: true, section });
  }

  async function saveSection(e: React.FormEvent) {
    e.preventDefault();
    if (sectionName.trim().length < 2) {
      toast.error('Escribe un nombre para la sección.');
      return;
    }
    if (sectionDialog.section) {
      const ok = await run(() => updateSectionAction(sectionDialog.section!.id, { name: sectionName, prep_time: sectionPrep || null }), 'Sección actualizada');
      if (ok) setSectionDialog({ open: false, section: null });
    } else if (activeMenu) {
      const res = await createSectionAction({ menuId: activeMenu.id, name: sectionName, prep_time: sectionPrep || null });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success('Sección creada');
      setSectionDialog({ open: false, section: null });
      refresh();
    }
  }

  async function saveMenu(e: React.FormEvent) {
    e.preventDefault();
    if (menuName.trim().length < 2) {
      toast.error('Escribe un nombre para el menú.');
      return;
    }
    if (menuDialog.mode === 'create') {
      const res = await createMenuAction(menuName);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success('Menú creado');
      setMenuDialog({ open: false, mode: 'create' });
      if (res.data?.id) setSelectedMenuId(res.data.id);
      refresh();
    } else if (activeMenu) {
      const ok = await run(() => renameMenuAction(activeMenu.id, menuName), 'Menú renombrado');
      if (ok) setMenuDialog({ open: false, mode: 'create' });
    }
  }

  async function handleConfirm() {
    if (!confirm) return;
    setBusy(true);
    await confirm.onConfirm();
    setBusy(false);
    setConfirm(null);
    refresh();
  }

  const unassigned = menuProducts.filter((p) => !p.section_id || !menuSections.some((s) => s.id === p.section_id));

  function renderProduct(p: Product, idx: number, siblings: Product[]) {
    const soldOut = p.stock !== null && p.stock !== undefined && p.stock <= 0;
    const hasVariants = p.variants.length > 0;
    const fromPrice = hasVariants ? Math.min(...p.variants.map((v) => v.price)) : p.price;
    return (
      <li key={p.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center" data-testid={`product-row-${p.id}`}>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-sand">
            {p.image_url ? (
              <img src={p.image_url} alt="" className="h-full w-full object-cover" loading="lazy" />
            ) : (
              <ImagePlus className="h-5 w-5 text-muted" aria-hidden />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-sm font-extrabold text-ink">{p.name}</p>
              {p.featured && (
                <Badge variant="gold" className="gap-0.5">
                  <Star className="h-3 w-3" aria-hidden /> Destacado
                </Badge>
              )}
              {p.badge && <Badge variant="brand">{p.badge}</Badge>}
              {soldOut && <Badge variant="red">Agotado</Badge>}
              {!p.available && <Badge variant="neutral">Oculto</Badge>}
            </div>
            {p.description && <p className="mt-0.5 line-clamp-1 text-xs text-muted">{p.description}</p>}
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
              <span className="font-bold text-ink">
                {hasVariants ? `Desde ${money(fromPrice, currency)}` : money(p.price, currency)}
              </span>
              {p.old_price !== null && p.old_price > p.price && <s>{money(p.old_price, currency)}</s>}
              {p.stock !== null && p.stock !== undefined && <span>· {soldOut ? 'Sin unidades' : `${p.stock} en stock`}</span>}
              {p.options.length > 0 && <span>· {p.options.length} grupo(s) de opciones</span>}
              {p.extras.length > 0 && <span>· {p.extras.length} extra(s)</span>}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={idx === 0 || busy}
            onClick={() => run(() => moveProductAction(p.id, 'up'))}
            aria-label={`Subir ${p.name}`}
          >
            <ArrowUp className="h-4 w-4" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={idx === siblings.length - 1 || busy}
            onClick={() => run(() => moveProductAction(p.id, 'down'))}
            aria-label={`Bajar ${p.name}`}
          >
            <ArrowDown className="h-4 w-4" aria-hidden />
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={() => run(() => duplicateProductAction(p.id), 'Producto duplicado')} aria-label={`Duplicar ${p.name}`} title="Duplicar">
            <Copy className="h-4 w-4" aria-hidden />
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setProductDialog({ open: true, product: p, sectionId: p.section_id })} aria-label={`Editar ${p.name}`}>
            <Pencil className="h-3.5 w-3.5" aria-hidden /> Editar
          </Button>
          <label className="flex min-h-[38px] cursor-pointer items-center gap-2 px-2 text-xs font-bold text-ink-2" title="Visible en el menú público">
            <Switch checked={p.available} onCheckedChange={(v) => run(() => setProductAvailableAction(p.id, v))} aria-label={`Disponible: ${p.name}`} />
            <span className="hidden lg:inline">Visible</span>
          </label>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() =>
              setConfirm({
                title: `¿Eliminar "${p.name}"?`,
                text: 'El producto se quitará del menú. Los pedidos anteriores no se modifican.',
                confirmLabel: 'Eliminar producto',
                onConfirm: async () => {
                  const res = await deleteProductAction(p.id);
                  if (res.ok) toast.success('Producto eliminado');
                  else toast.error(res.error);
                },
              })
            }
            aria-label={`Eliminar ${p.name}`}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </li>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="min-w-0 lg:flex-1">
          <p className="section-label">Menú</p>
          <h1 className="mt-1 font-display text-3xl tracking-tight text-ink sm:text-4xl">Tu carta</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Organiza secciones y productos. Lo que guardas aquí se ve al instante en tu link público.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap">
          <span
            className={cn(
              'whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-extrabold',
              atProductLimit ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100' : 'border-line bg-card text-ink-2'
            )}
            data-testid="product-limit"
          >
            {totalProducts} / {limits.products} productos
          </span>
          <Button variant="secondary" size="sm" onClick={openCreateSection}>
            <FolderPlus className="h-4 w-4" aria-hidden /> Nueva sección
          </Button>
          <Button size="sm" onClick={() => openCreateProduct(null)} data-testid="new-product">
            <Plus className="h-4 w-4" aria-hidden /> Nuevo producto
          </Button>
        </div>
      </div>

      {/* Selector de menús */}
      <div className="rounded-2xl border border-line bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          {sortedMenus.map((m) => {
            const selected = m.id === activeMenu?.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMenuId(m.id)}
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-bold transition-colors',
                  selected ? 'bg-ink text-paper' : 'border border-line bg-paper text-ink-2 hover:bg-sand'
                )}
                data-testid={`menu-tab-${m.id}`}
              >
                {m.name}
                {m.is_active && <span className={cn('chip px-1.5 py-0.5 text-[10px]', selected ? 'bg-paper/20 text-paper' : 'bg-green-soft text-green-dark')}>Publicado</span>}
              </button>
            );
          })}
          {sortedMenus.length < limits.menus ? (
            <button
              type="button"
              onClick={() => {
                setMenuName('');
                setMenuDialog({ open: true, mode: 'create' });
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-dashed border-line px-4 text-sm font-bold text-accent hover:bg-sand"
            >
              <Plus className="h-4 w-4" aria-hidden /> Añadir menú
            </button>
          ) : (
            <span className="px-2 text-xs text-muted">
              {limits.menus === 1 ? 'Tu plan incluye 1 menú.' : `Máximo ${limits.menus} menús.`}
            </span>
          )}
        </div>

        {activeMenu && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line px-1 pt-3 text-sm">
            {activeMenu.is_active ? (
              <span className="flex items-center gap-1.5 text-xs font-bold text-green-dark">
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden /> Los clientes ven este menú
              </span>
            ) : (
              <>
                <span className="text-xs font-semibold text-muted">Este menú aún no está publicado.</span>
                <Button variant="secondary" size="sm" onClick={() => run(() => setActiveMenuAction(activeMenu.id), 'Menú publicado')}>
                  Publicar este menú
                </Button>
              </>
            )}
            <span className="flex-1" />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setMenuName(activeMenu.name);
                setMenuDialog({ open: true, mode: 'rename' });
              }}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden /> Renombrar
            </Button>
            {sortedMenus.length > 1 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40"
                onClick={() =>
                  setConfirm({
                    title: `¿Eliminar el menú "${activeMenu.name}"?`,
                    text: 'Se eliminarán también sus secciones y productos. Esta acción no se puede deshacer.',
                    confirmLabel: 'Eliminar menú',
                    onConfirm: async () => {
                      const res = await deleteMenuAction(activeMenu.id);
                      if (res.ok) toast.success('Menú eliminado');
                      else toast.error(res.error);
                    },
                  })
                }
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden /> Eliminar
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Secciones y productos */}
      {!activeMenu ? (
        <div className="rounded-2xl border border-dashed border-line bg-card p-10 text-center">
          <p className="font-display text-2xl text-ink">Aún no tienes menús</p>
          <p className="mt-1 text-sm text-muted">Crea tu primer menú para empezar a agregar productos.</p>
        </div>
      ) : menuSections.length === 0 && menuProducts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card p-10 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent-soft text-accent">
            <FolderPlus className="h-6 w-6" aria-hidden />
          </span>
          <h2 className="mt-4 font-display text-2xl text-ink">Empieza por una sección</h2>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted">
            Las secciones agrupan tus productos: Hamburguesas, Bebidas, Postres… También puedes crear productos sin sección.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button onClick={openCreateSection}>
              <FolderPlus className="h-4 w-4" aria-hidden /> Crear primera sección
            </Button>
            <Button variant="secondary" onClick={() => openCreateProduct(null)}>
              <Plus className="h-4 w-4" aria-hidden /> Crear producto sin sección
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {menuSections.map((section, sIdx) => {
            const list = menuProducts.filter((p) => p.section_id === section.id);
            return (
              <section key={section.id} className="rounded-2xl border border-line bg-card" data-testid={`section-${section.id}`}>
                <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 sm:px-5">
                  <div className="w-full min-w-0 sm:w-auto sm:flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="min-w-0 break-words font-display text-xl text-ink">{section.name}</h2>
                      {section.prep_time && (
                        <span className="chip shrink-0 whitespace-nowrap bg-sand text-ink-2">{section.prep_time}</span>
                      )}
                      <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-muted">
                        {list.length} producto{list.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                  <div className="flex w-full items-center gap-0.5 sm:w-auto">
                    <Button variant="ghost" size="icon-sm" disabled={sIdx === 0 || busy} onClick={() => run(() => moveSectionAction(section.id, 'up'))} aria-label={`Subir sección ${section.name}`}>
                      <ArrowUp className="h-4 w-4" aria-hidden />
                    </Button>
                    <Button variant="ghost" size="icon-sm" disabled={sIdx === menuSections.length - 1 || busy} onClick={() => run(() => moveSectionAction(section.id, 'down'))} aria-label={`Bajar sección ${section.name}`}>
                      <ArrowDown className="h-4 w-4" aria-hidden />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => openEditSection(section)} aria-label={`Editar sección ${section.name}`}>
                      <Pencil className="h-4 w-4" aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() =>
                        setConfirm({
                          title: `¿Eliminar la sección "${section.name}"?`,
                          text: list.length > 0 ? 'Los productos de esta sección no se borran: pasan a "Sin sección".' : 'La sección se eliminará del menú.',
                          confirmLabel: 'Eliminar sección',
                          onConfirm: async () => {
                            const res = await deleteSectionAction(section.id);
                            if (res.ok) toast.success('Sección eliminada');
                            else toast.error(res.error);
                          },
                        })
                      }
                      aria-label={`Eliminar sección ${section.name}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </Button>
                    <Button variant="secondary" size="sm" className="ml-auto sm:ml-1" onClick={() => openCreateProduct(section.id)}>
                      <Plus className="h-3.5 w-3.5" aria-hidden /> Producto
                    </Button>
                  </div>
                </div>
                {list.length === 0 ? (
                  <div className="px-5 py-6 text-center text-sm text-muted">
                    Aún no hay productos en esta sección.{' '}
                    <button type="button" onClick={() => openCreateProduct(section.id)} className="font-bold text-accent hover:underline">
                      Agregar el primero
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-line px-4 sm:px-5">{list.map((p, i) => renderProduct(p, i, list))}</ul>
                )}
              </section>
            );
          })}

          {unassigned.length > 0 && (
            <section className="rounded-2xl border border-line bg-card" data-testid="section-unassigned">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
                <div>
                  <h2 className="font-display text-xl text-ink">Sin sección</h2>
                  <p className="text-xs text-muted">Aparecen después de las secciones en tu menú público.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => openCreateProduct(null)}>
                  <Plus className="h-3.5 w-3.5" aria-hidden /> Producto
                </Button>
              </div>
              <ul className="divide-y divide-line px-4 sm:px-5">{unassigned.map((p, i) => renderProduct(p, i, unassigned))}</ul>
            </section>
          )}

          {plan === 'free' && totalProducts >= 8 && (
            <p className="rounded-2xl border border-line bg-card px-4 py-3 text-sm text-muted">
              Tu plan Free incluye hasta {limits.products} productos. Cuando llegues al límite, tus productos actuales siguen funcionando; para agregar más, mejora tu plan.
            </p>
          )}
        </div>
      )}

      {/* Dialog producto */}
      {activeMenu && (
        <ProductDialog
          open={productDialog.open}
          onOpenChange={(o) => setProductDialog((d) => ({ ...d, open: o }))}
          product={productDialog.product}
          menuId={activeMenu.id}
          sections={menuSections}
          defaultSectionId={productDialog.sectionId}
          onSaved={refresh}
        />
      )}

      {/* Dialog sección */}
      <Dialog open={sectionDialog.open} onOpenChange={(o) => setSectionDialog((d) => ({ ...d, open: o }))}>
        <DialogContent title={sectionDialog.section ? 'Editar sección' : 'Nueva sección'} description="Agrupa tus productos por tipo o momento del día." className="max-w-md">
          <form onSubmit={saveSection}>
            <div className="space-y-4 p-5">
              <div>
                <Label htmlFor="sec-name">Nombre *</Label>
                <Input id="sec-name" value={sectionName} onChange={(e) => setSectionName(e.target.value)} placeholder="Ej. Hamburguesas" maxLength={60} autoFocus required />
              </div>
              <div>
                <Label htmlFor="sec-prep">Tiempo de preparación (opcional)</Label>
                <Input id="sec-prep" value={sectionPrep} onChange={(e) => setSectionPrep(e.target.value)} placeholder="Ej. 12-15 min" maxLength={40} />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-line px-5 py-3.5">
              <Button variant="secondary" onClick={() => setSectionDialog({ open: false, section: null })}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                {sectionDialog.section ? 'Guardar' : 'Crear sección'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog menú */}
      <Dialog open={menuDialog.open} onOpenChange={(o) => setMenuDialog((d) => ({ ...d, open: o }))}>
        <DialogContent title={menuDialog.mode === 'create' ? 'Añadir menú' : 'Renombrar menú'} description="Ideal para sucursales o cartas de temporada." className="max-w-md">
          <form onSubmit={saveMenu}>
            <div className="space-y-4 p-5">
              <div>
                <Label htmlFor="menu-name">Nombre del menú *</Label>
                <Input id="menu-name" value={menuName} onChange={(e) => setMenuName(e.target.value)} placeholder="Ej. Sucursal Centro" maxLength={60} autoFocus required />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-line px-5 py-3.5">
              <Button variant="secondary" onClick={() => setMenuDialog((d) => ({ ...d, open: false }))}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                {menuDialog.mode === 'create' ? 'Crear menú' : 'Guardar'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmación */}
      <Dialog open={Boolean(confirm)} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent title={confirm?.title ?? ''} className="max-w-md">
          <div className="p-5">
            <p className="text-sm leading-relaxed text-ink-2">{confirm?.text}</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirm(null)}>
                Cancelar
              </Button>
              <Button variant="danger" onClick={handleConfirm} disabled={busy} data-testid="confirm-delete">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Trash2 className="h-4 w-4" aria-hidden />}
                {confirm?.confirmLabel ?? 'Eliminar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Califícanos */}
      <section className="mt-8 rounded-2xl border border-line bg-card p-5" data-testid="review-qbite">
        <h2 className="font-display text-xl tracking-tight text-ink">Califícanos</h2>
        <p className="mt-1 text-sm text-ink-2">¿Qué te parece Qbite? Tu opinión nos ayuda a mejorar.</p>
        <div className="mt-3 flex items-center gap-1" role="radiogroup" aria-label="Calificación">
          {[1, 2, 3, 4, 5].map((i) => {
            const value = i;
            const half = i - 0.5;
            const fullFilled = reviewRating >= value;
            const halfFilled = reviewRating === half;
            return (
              <div key={i} className="relative h-9 w-9 select-none">
                <button
                  type="button"
                  onClick={() => setReviewRating(half)}
                  aria-label={`${half} estrellas`}
                  className="absolute inset-y-0 left-0 z-10 w-1/2 cursor-pointer"
                  data-testid={`star-half-${half}`}
                />
                <button
                  type="button"
                  onClick={() => setReviewRating(value)}
                  aria-label={`${value} estrellas`}
                  className="absolute inset-y-0 right-0 z-10 w-1/2 cursor-pointer"
                  data-testid={`star-full-${value}`}
                />
                <span className="pointer-events-none absolute inset-0 grid place-items-center text-2xl" style={{ color: 'var(--m-border)' }}>
                  ☆
                </span>
                {(fullFilled || halfFilled) && (
                  <span
                    className="pointer-events-none absolute inset-y-0 left-0 grid place-items-center text-2xl"
                    style={{
                      width: fullFilled ? '100%' : '50%',
                      color: '#F2B45C',
                      overflow: 'hidden',
                    }}
                  >
                    ★
                  </span>
                )}
              </div>
            );
          })}
          <span className="ml-2 text-sm font-bold text-ink">{reviewRating > 0 ? `${reviewRating} / 5` : ''}</span>
        </div>
        <textarea
          value={reviewComment}
          onChange={(e) => setReviewComment(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder="Cuéntanos tu experiencia (opcional)"
          className="mt-3 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
          data-testid="review-comment"
        />
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={submitReview}
            disabled={reviewBusy || reviewRating < 0.5}
            className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            data-testid="review-submit"
          >
            {reviewBusy ? 'Enviando…' : 'Enviar reseña'}
          </button>
          {reviewMsg && <p className="text-sm text-ink-2">{reviewMsg}</p>}
        </div>
      </section>
    </div>
  );
}

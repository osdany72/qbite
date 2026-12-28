'use client';

import * as React from 'react';
import { ImagePlus, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { createProductAction, updateProductAction } from '@/app/dashboard/actions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { uploadImageFile } from '@/lib/upload-client';
import type { Extra, OptionGroup, Product, ProductDraftInput, Section, Variant } from '@/lib/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  menuId: string;
  sections: Section[];
  defaultSectionId?: string | null;
  onSaved: () => void;
}

const emptyGroup = (): OptionGroup => ({ name: '', required: true, choices: [{ name: '', price: 0 }] });

export function ProductDialog({ open, onOpenChange, product, menuId, sections, defaultSectionId, onSaved }: Props) {
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [price, setPrice] = React.useState('');
  const [oldPrice, setOldPrice] = React.useState('');
  const [sectionId, setSectionId] = React.useState<string>('');
  const [imageUrl, setImageUrl] = React.useState('');
  const [badge, setBadge] = React.useState('');
  const [prepTime, setPrepTime] = React.useState('');
  const [available, setAvailable] = React.useState(true);
  const [featured, setFeatured] = React.useState(false);
  const [trackStock, setTrackStock] = React.useState(false);
  const [stock, setStock] = React.useState('0');
  const [variants, setVariants] = React.useState<Variant[]>([]);
  const [options, setOptions] = React.useState<OptionGroup[]>([]);
  const [extras, setExtras] = React.useState<Extra[]>([]);
  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) return;
    setName(product?.name ?? '');
    setDescription(product?.description ?? '');
    setPrice(product ? String(product.price) : '');
    setOldPrice(product?.old_price !== null && product?.old_price !== undefined ? String(product.old_price) : '');
    setSectionId(product?.section_id ?? defaultSectionId ?? '');
    setImageUrl(product?.image_url ?? '');
    setBadge(product?.badge ?? '');
    setPrepTime(product?.prep_time ?? '');
    setAvailable(product?.available ?? true);
    setFeatured(product?.featured ?? false);
    setTrackStock(product?.stock !== null && product?.stock !== undefined);
    setStock(product?.stock !== null && product?.stock !== undefined ? String(product.stock) : '0');
    setVariants(product?.variants ? product.variants.map((v) => ({ ...v })) : []);
    setOptions(
      product?.options
        ? product.options.map((g) => ({ ...g, choices: g.choices.map((c) => ({ ...c })) }))
        : []
    );
    setExtras(product?.extras ? product.extras.map((e) => ({ ...e })) : []);
  }, [open, product, defaultSectionId]);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('La imagen supera los 2 MB. Usa una más ligera.');
      return;
    }
    setUploading(true);
    const res = await uploadImageFile(file);
    setUploading(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setImageUrl(res.url);
    toast.success('Imagen lista');
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return toast.error('Escribe el nombre del producto.');
    const priceNum = Number(price);
    if (!Number.isFinite(priceNum) || priceNum < 0) return toast.error('Escribe un precio válido.');

    const payload: ProductDraftInput = {
      menu_id: menuId,
      section_id: sectionId || null,
      name: name.trim(),
      description: description.trim() || null,
      price: priceNum,
      old_price: oldPrice.trim() === '' ? null : Number(oldPrice),
      image_url: imageUrl.trim() || null,
      badge: badge.trim() || null,
      available,
      stock: trackStock ? Math.max(0, Math.floor(Number(stock) || 0)) : null,
      prep_time: prepTime.trim() || null,
      featured,
      variants: variants.filter((v) => v.name.trim()),
      options: options
        .map((g) => ({ ...g, name: g.name.trim(), choices: g.choices.filter((c) => c.name.trim()) }))
        .filter((g) => g.name && g.choices.length > 0),
      extras: extras.filter((x) => x.name.trim()),
    };

    setSaving(true);
    const res = product ? await updateProductAction(product.id, payload) : await createProductAction(payload);
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(product ? 'Producto actualizado' : 'Producto creado');
    onOpenChange(false);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={product ? 'Editar producto' : 'Nuevo producto'} description="Los cambios se publican al instante en tu menú." className="max-w-2xl">
        <form onSubmit={submit} className="flex flex-col">
          <div className="space-y-5 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="p-name">Nombre del producto *</Label>
                <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Hamburguesa clásica" maxLength={80} required />
              </div>
              <div>
                <Label htmlFor="p-section">Sección</Label>
                <Select id="p-section" value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
                  <option value="">Sin sección</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="p-badge">Etiqueta (opcional)</Label>
                <Input id="p-badge" value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="Popular, Nuevo, Casero…" maxLength={24} />
              </div>
              <div>
                <Label htmlFor="p-price">Precio *</Label>
                <Input id="p-price" type="number" inputMode="decimal" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="5.50" required />
              </div>
              <div>
                <Label htmlFor="p-old">Precio anterior (promoción)</Label>
                <Input id="p-old" type="number" inputMode="decimal" min="0" step="0.01" value={oldPrice} onChange={(e) => setOldPrice(e.target.value)} placeholder="Opcional" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="p-desc">Descripción</Label>
                <Textarea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ingredientes, tamaño, acompañamiento…" maxLength={400} rows={2} />
              </div>
              <div>
                <Label htmlFor="p-prep">Tiempo de preparación</Label>
                <Input id="p-prep" value={prepTime} onChange={(e) => setPrepTime(e.target.value)} placeholder="15 min" maxLength={40} />
              </div>
              <div>
                <Label>Control de stock</Label>
                <div className="flex items-center gap-3">
                  <Switch checked={trackStock} onCheckedChange={setTrackStock} id="p-stock-toggle" aria-label="Controlar stock" />
                  {trackStock ? (
                    <Input type="number" min={0} step={1} value={stock} onChange={(e) => setStock(e.target.value)} className="w-28" aria-label="Unidades disponibles" />
                  ) : (
                    <span className="text-xs text-muted">Sin límite de unidades</span>
                  )}
                </div>
              </div>
            </div>

            {/* Imagen */}
            <div className="rounded-2xl border border-line bg-paper p-4">
              <Label>Foto del producto</Label>
              <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-card">
                  {imageUrl ? (
                    <img src={imageUrl} alt="Vista previa del producto" className="h-full w-full object-cover" />
                  ) : (
                    <ImagePlus className="h-6 w-6 text-muted" aria-hidden />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleFile} />
                    <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ImagePlus className="h-4 w-4" aria-hidden />}
                      Subir imagen
                    </Button>
                    {imageUrl && (
                      <Button variant="ghost" size="sm" onClick={() => setImageUrl('')}>
                        Quitar
                      </Button>
                    )}
                  </div>
                  <Input value={imageUrl.startsWith('data:') ? '' : imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="o pega una URL: https://…" aria-label="URL de la imagen" />
                  <p className="hint">PNG, JPG o WebP de hasta 2 MB. Si es una foto horizontal se recorta al centro.</p>
                </div>
              </div>
            </div>

            {/* Interruptores */}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-paper px-4 py-3">
                <span>
                  <span className="block text-sm font-bold text-ink">Disponible</span>
                  <span className="block text-xs text-muted">Si lo apagas, no aparece en el menú público.</span>
                </span>
                <Switch checked={available} onCheckedChange={setAvailable} aria-label="Disponible" />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-paper px-4 py-3">
                <span>
                  <span className="block text-sm font-bold text-ink">Destacado</span>
                  <span className="block text-xs text-muted">Aparece en la franja &quot;Lo más pedido&quot;.</span>
                </span>
                <Switch checked={featured} onCheckedChange={setFeatured} aria-label="Destacado" />
              </label>
            </div>

            {/* Variantes */}
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="mb-0">Variantes / tamaños</Label>
                  <p className="hint">Cada variante tiene su propio precio y reemplaza al precio base.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setVariants((v) => [...v, { name: '', price: 0 }])}>
                  <Plus className="h-4 w-4" aria-hidden /> Añadir
                </Button>
              </div>
              {variants.length > 0 && (
                <div className="mt-2 space-y-2">
                  {variants.map((v, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input
                        aria-label={`Nombre de variante ${i + 1}`}
                        value={v.name}
                        placeholder="Ej. Grande"
                        onChange={(e) => setVariants((list) => list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                      />
                      <Input
                        aria-label={`Precio de variante ${i + 1}`}
                        type="number"
                        min="0"
                        step="0.01"
                        className="w-28 shrink-0"
                        value={v.price}
                        onChange={(e) => setVariants((list) => list.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) || 0 } : x)))}
                      />
                      <Button variant="ghost" size="icon-sm" onClick={() => setVariants((list) => list.filter((_, j) => j !== i))} aria-label={`Quitar variante ${i + 1}`}>
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Grupos de opciones */}
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="mb-0">Opciones (el cliente elige una por grupo)</Label>
                  <p className="hint">Marca &quot;Obligatoria&quot; para exigir la elección antes de agregar al carrito.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setOptions((o) => [...o, emptyGroup()])}>
                  <Plus className="h-4 w-4" aria-hidden /> Grupo
                </Button>
              </div>
              {options.length > 0 && (
                <div className="mt-2 space-y-3">
                  {options.map((g, gi) => (
                    <div key={gi} className="rounded-2xl border border-line bg-paper p-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          aria-label={`Nombre del grupo ${gi + 1}`}
                          value={g.name}
                          placeholder="Ej. Término de la carne"
                          className="min-w-[180px] flex-1"
                          onChange={(e) => setOptions((list) => list.map((x, j) => (j === gi ? { ...x, name: e.target.value } : x)))}
                        />
                        <label className="flex items-center gap-2 text-xs font-bold text-ink-2">
                          <Switch
                            checked={g.required}
                            onCheckedChange={(v) => setOptions((list) => list.map((x, j) => (j === gi ? { ...x, required: v } : x)))}
                            aria-label="Obligatoria"
                          />
                          Obligatoria
                        </label>
                        <Button variant="ghost" size="icon-sm" onClick={() => setOptions((list) => list.filter((_, j) => j !== gi))} aria-label={`Quitar grupo ${gi + 1}`}>
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </Button>
                      </div>
                      <div className="mt-2 space-y-2">
                        {g.choices.map((c, ci) => (
                          <div key={ci} className="flex items-center gap-2">
                            <Input
                              aria-label={`Opción ${ci + 1} del grupo ${gi + 1}`}
                              value={c.name}
                              placeholder="Ej. Bien cocida"
                              onChange={(e) =>
                                setOptions((list) =>
                                  list.map((x, j) =>
                                    j === gi ? { ...x, choices: x.choices.map((y, k) => (k === ci ? { ...y, name: e.target.value } : y)) } : x
                                  )
                                )
                              }
                            />
                            <Input
                              aria-label={`Precio de la opción ${ci + 1}`}
                              type="number"
                              min="0"
                              step="0.01"
                              className="w-24 shrink-0"
                              value={c.price}
                              onChange={(e) =>
                                setOptions((list) =>
                                  list.map((x, j) =>
                                    j === gi ? { ...x, choices: x.choices.map((y, k) => (k === ci ? { ...y, price: Number(e.target.value) || 0 } : y)) } : x
                                  )
                                )
                              }
                            />
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() =>
                                setOptions((list) => list.map((x, j) => (j === gi ? { ...x, choices: x.choices.filter((_, k) => k !== ci) } : x)))
                              }
                              aria-label={`Quitar opción ${ci + 1}`}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden />
                            </Button>
                          </div>
                        ))}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-1"
                        onClick={() =>
                          setOptions((list) => list.map((x, j) => (j === gi ? { ...x, choices: [...x.choices, { name: '', price: 0 }] } : x)))
                        }
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden /> Añadir opción
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Extras */}
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="mb-0">Extras (el cliente puede añadir varios)</Label>
                  <p className="hint">Ej. Queso extra +$1.00, Bacon +$1.50.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setExtras((x) => [...x, { name: '', price: 0 }])}>
                  <Plus className="h-4 w-4" aria-hidden /> Añadir
                </Button>
              </div>
              {extras.length > 0 && (
                <div className="mt-2 space-y-2">
                  {extras.map((x, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input
                        aria-label={`Nombre del extra ${i + 1}`}
                        value={x.name}
                        placeholder="Ej. Queso extra"
                        onChange={(e) => setExtras((list) => list.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))}
                      />
                      <Input
                        aria-label={`Precio del extra ${i + 1}`}
                        type="number"
                        min="0"
                        step="0.01"
                        className="w-28 shrink-0"
                        value={x.price}
                        onChange={(e) => setExtras((list) => list.map((y, j) => (j === i ? { ...y, price: Number(e.target.value) || 0 } : y)))}
                      />
                      <Button variant="ghost" size="icon-sm" onClick={() => setExtras((list) => list.filter((_, j) => j !== i))} aria-label={`Quitar extra ${i + 1}`}>
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-line bg-card px-5 py-3.5">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving || uploading} data-testid="save-product">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              {product ? 'Guardar cambios' : 'Crear producto'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

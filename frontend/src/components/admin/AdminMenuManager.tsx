import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Pencil, Plus, Save } from "lucide-react";
import { toast } from "sonner";
import { CategoryFormDialog } from "@/components/admin/CategoryFormDialog";
import { ProductFormDialog } from "@/components/admin/ProductFormDialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { apiDelete, apiPatch, apiPost } from "@/lib/api";
import { errorDetail } from "@/lib/errors";
import type { MenuResponse, Product } from "@/lib/types";

function useInvalidateMenu() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ["admin-menu"] });
    void qc.invalidateQueries({ queryKey: ["menu"] });
  };
}

function ProductRow({ product }: { product: Product }) {
  const invalidate = useInvalidateMenu();
  const [sizes, setSizes] = useState(product.sizes);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setSizes(product.sizes);
    setDirty(false);
  }, [product.sizes]);

  const savePrices = useMutation({
    mutationFn: () =>
      apiPatch(`/admin/products/${product.id}`, {
        sizes: sizes.map((s) => ({ id: s.id, name: s.name, price: Number(s.price) || 0 })),
      }),
    onSuccess: () => {
      toast.success("Preços atualizados");
      invalidate();
    },
    onError: (err) => toast.error(errorDetail(err)),
  });

  const toggleAvailable = useMutation({
    mutationFn: (available: boolean) => apiPatch(`/admin/products/${product.id}`, { available }),
    onSuccess: (_data, available) => {
      toast.success(available ? "Produto de volta ao ar" : "Produto marcado como esgotado");
      invalidate();
    },
    onError: (err) => toast.error(errorDetail(err)),
  });

  return (
    <div className="rounded-2xl border border-[#E8DDD5] bg-card p-3" data-testid={`admin-product-${product.id}`}>
      <div className="flex items-center gap-3">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-12 w-12 shrink-0 rounded-lg border border-[#E8DDD5] object-cover"
          />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#FFF8EE] text-[#C8B4A8]">
            <ImagePlus className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-[#2A1810]">{product.name}</p>
          {product.description && <p className="truncate text-xs text-[#7C5D4F]">{product.description}</p>}
        </div>
        <label className="flex shrink-0 items-center gap-2 text-xs font-semibold text-red-700">
          <Checkbox
            data-testid={`admin-sold-out-${product.id}`}
            checked={!product.available}
            onCheckedChange={(c) => toggleAvailable.mutate(!c)}
          />
          Esgotado
        </label>
        <button
          type="button"
          data-testid={`admin-edit-product-${product.id}`}
          onClick={() => onEditProduct(product)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#7C5D4F] transition-colors hover:bg-[#FEF3C7] hover:text-[#D9381E]"
          aria-label={`Editar ${product.name}`}
        >
          <Pencil className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 pl-0 sm:pl-15">
        {sizes.map((s, idx) => (
          <label
            key={s.id}
            className="flex items-center gap-1.5 rounded-full bg-[#FFF8EE] py-1 pl-3 pr-1 text-xs font-semibold text-[#7C5D4F]"
          >
            {s.name.split(" (")[0]}
            <Input
              data-testid={`admin-price-input-${product.id}-${s.id}`}
              type="number"
              step={0.5}
              min={0}
              value={s.price}
              onChange={(e) => {
                const value = Number(e.target.value);
                setSizes((prev) => prev.map((x, i) => (i === idx ? { ...x, price: value } : x)));
                setDirty(true);
              }}
              className="h-8 w-24 rounded-full border-[#E8DDD5] text-right text-sm font-bold text-[#2A1810]"
            />
          </label>
        ))}
        {dirty && (
          <Button
            type="button"
            size="sm"
            data-testid={`admin-save-prices-${product.id}`}
            disabled={savePrices.isPending}
            onClick={() => savePrices.mutate()}
            className="h-8 rounded-full bg-green-600 px-3 text-xs font-bold text-white hover:bg-green-700"
          >
            <Save className="h-3.5 w-3.5" /> Salvar
          </Button>
        )}
      </div>
    </div>
  );
}

// `onEditProduct` é estável (definido no escopo do módulo pelo pai via closure abaixo).
let onEditProduct: (product: Product) => void;

function AddonCreateDialog({ categoryId, onClose }: { categoryId: string | null; onClose: () => void }) {
  const invalidate = useInvalidateMenu();
  const [name, setName] = useState("");
  useEffect(() => {
    if (categoryId) setName("");
  }, [categoryId]);
  const create = useMutation({
    mutationFn: () => apiPost(`/admin/addons`, { category_id: categoryId, name: name.trim() }),
    onSuccess: () => {
      toast.success("Adicional criado");
      invalidate();
      onClose();
    },
    onError: (err) => toast.error(errorDetail(err)),
  });
  return (
    <Dialog open={categoryId !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-2xl sm:max-w-sm" data-testid="addon-form-dialog">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-extrabold text-[#2A1810]">Novo adicional</DialogTitle>
        </DialogHeader>
        <Input
          data-testid="addon-form-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex: Catupiry"
          className="h-11 border-[#E8DDD5]"
        />
        <DialogFooter>
          <Button
            type="button"
            data-testid="addon-form-save"
            disabled={create.isPending || name.trim().length < 2}
            onClick={() => create.mutate()}
            className="h-11 w-full rounded-full bg-[#D9381E] font-bold text-white"
          >
            {create.isPending ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CategoryAddonPrice({ categoryId, addonPrice }: { categoryId: string; addonPrice: number }) {
  const invalidate = useInvalidateMenu();
  const [value, setValue] = useState(String(addonPrice));
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    setValue(String(addonPrice));
    setDirty(false);
  }, [addonPrice]);
  const save = useMutation({
    mutationFn: () => apiPatch(`/admin/categories/${categoryId}`, { addon_price: Number(value) || 0 }),
    onSuccess: () => {
      toast.success("Preço do adicional atualizado");
      invalidate();
    },
    onError: (err) => toast.error(errorDetail(err)),
  });
  return (
    <div className="flex items-center gap-1.5">
      <label className="flex items-center gap-1 text-xs font-semibold text-[#7C5D4F]">
        Adicional
        <Input
          data-testid={`admin-addon-price-input-${categoryId}`}
          type="number"
          step={0.5}
          min={0}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setDirty(true);
          }}
          className="h-8 w-20 rounded-full border-[#E8DDD5] text-right text-sm font-bold text-[#2A1810]"
        />
      </label>
      {dirty && (
        <Button
          type="button"
          size="sm"
          data-testid={`admin-save-addon-price-${categoryId}`}
          disabled={save.isPending}
          onClick={() => save.mutate()}
          className="h-8 rounded-full bg-green-600 px-2.5 text-xs font-bold text-white hover:bg-green-700"
        >
          <Save className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
}

function AddonRow({ addonId, name, available }: { addonId: string; name: string; available: boolean }) {
  const invalidate = useInvalidateMenu();
  const toggle = useMutation({
    mutationFn: (next: boolean) => apiPatch(`/admin/addons/${addonId}`, { available: next }),
    onSuccess: () => invalidate(),
    onError: (err) => toast.error(errorDetail(err)),
  });
  const remove = useMutation({
    mutationFn: () => apiDelete<void>(`/admin/addons/${addonId}`),
    onSuccess: () => {
      toast.success("Adicional removido");
      invalidate();
    },
    onError: (err) => toast.error(errorDetail(err)),
  });
  return (
    <div className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl bg-card px-3 text-sm font-medium text-[#2A1810]">
      <span>{name}</span>
      <span className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-[#7C5D4F]">
          <Checkbox
            data-testid={`admin-addon-${addonId}`}
            checked={available}
            onCheckedChange={(c) => toggle.mutate(Boolean(c))}
          />
          Disponível
        </label>
        <button
          type="button"
          data-testid={`admin-addon-remove-${addonId}`}
          onClick={() => remove.mutate()}
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#7C5D4F] transition-colors hover:bg-red-50 hover:text-red-700"
          aria-label={`Remover ${name}`}
        >
          ×
        </button>
      </span>
    </div>
  );
}

export function AdminMenuManager({ menu }: { menu?: MenuResponse }) {
  const [productDialog, setProductDialog] = useState<{ product: Product | null; categoryId: string } | null>(null);
  const [categoryDialog, setCategoryDialog] = useState<"new" | "edit" | null>(null);
  const [categoryToEdit, setCategoryToEdit] = useState<MenuResponse["categories"][number] | null>(null);
  const [addonCategoryId, setAddonCategoryId] = useState<string | null>(null);

  onEditProduct = (product: Product) => setProductDialog({ product, categoryId: product.category_id });

  if (!menu) {
    return (
      <div className="space-y-3" data-testid="admin-menu-loading">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-testid="admin-new-category"
          onClick={() => {
            setCategoryToEdit(null);
            setCategoryDialog("new");
          }}
          className="h-11 rounded-full"
        >
          <Plus className="h-4 w-4" /> Nova categoria
        </Button>
      </div>

      {menu.categories.map((cat) => {
        const products = menu.products.filter((p) => p.category_id === cat.id);
        const addons = menu.addons.filter((a) => a.category_id === cat.id);
        return (
          <section key={cat.id} data-testid={`admin-category-${cat.id}`}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <h3 className="font-heading text-base font-extrabold text-[#2A1810]">{cat.name}</h3>
                <button
                  type="button"
                  data-testid={`admin-edit-category-${cat.id}`}
                  onClick={() => {
                    setCategoryToEdit(cat);
                    setCategoryDialog("edit");
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#7C5D4F] transition-colors hover:bg-[#FEF3C7] hover:text-[#D9381E]"
                  aria-label={`Editar categoria ${cat.name}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                {addons.length > 0 && <CategoryAddonPrice categoryId={cat.id} addonPrice={cat.addon_price} />}
                <Button
                  type="button"
                  size="sm"
                  data-testid={`admin-new-product-${cat.id}`}
                  onClick={() => setProductDialog({ product: null, categoryId: cat.id })}
                  className="h-11 rounded-full bg-[#D9381E] px-3 text-xs font-bold text-white"
                >
                  <Plus className="h-4 w-4" /> Novo produto
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              {products.map((p) => (
                <ProductRow key={p.id} product={p} />
              ))}
              {products.length === 0 && (
                <p className="rounded-2xl border border-dashed border-[#E8DDD5] p-4 text-center text-xs text-[#7C5D4F]">
                  Nenhum produto nesta categoria ainda
                </p>
              )}
              {addons.length > 0 && (
                <div className="space-y-1 rounded-2xl border border-dashed border-[#E8DDD5] p-2">
                  <div className="flex items-center justify-between px-1">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#7C5D4F]">Adicionais da categoria</p>
                    <button
                      type="button"
                      data-testid={`admin-new-addon-${cat.id}`}
                      onClick={() => setAddonCategoryId(cat.id)}
                      className="flex h-9 items-center gap-1 rounded-full px-2 text-xs font-bold text-[#C83803] transition-colors hover:bg-[#FEF3C7]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Adicionar
                    </button>
                  </div>
                  {addons.map((a) => (
                    <AddonRow key={a.id} addonId={a.id} name={a.name} available={a.available} />
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}

      <ProductFormDialog
        open={productDialog !== null}
        product={productDialog?.product ?? null}
        defaultCategoryId={productDialog?.categoryId}
        categories={menu.categories}
        onClose={() => setProductDialog(null)}
      />
      <CategoryFormDialog
        open={categoryDialog !== null}
        category={categoryToEdit}
        onClose={() => setCategoryDialog(null)}
      />
      <AddonCreateDialog categoryId={addonCategoryId} onClose={() => setAddonCategoryId(null)} />
    </div>
  );
}

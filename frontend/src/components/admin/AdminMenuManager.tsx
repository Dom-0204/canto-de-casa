import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { apiPatch } from "@/lib/api";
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
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-[#2A1810]">{product.name}</p>
        <label className="flex shrink-0 items-center gap-2 text-xs font-semibold text-red-700">
          <Checkbox
            data-testid={`admin-sold-out-${product.id}`}
            checked={!product.available}
            onCheckedChange={(c) => toggleAvailable.mutate(!c)}
          />
          Esgotado
        </label>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {sizes.map((s, idx) => (
          <label key={s.id} className="flex items-center gap-1.5 rounded-full bg-[#FFF8EE] py-1 pl-3 pr-1 text-xs font-semibold text-[#7C5D4F]">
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

function AddonRow({ addonId, name, available }: { addonId: string; name: string; available: boolean }) {
  const invalidate = useInvalidateMenu();
  const toggle = useMutation({
    mutationFn: (next: boolean) => apiPatch(`/admin/addons/${addonId}`, { available: next }),
    onSuccess: () => invalidate(),
    onError: (err) => toast.error(errorDetail(err)),
  });
  return (
    <label className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl bg-card px-3 text-sm font-medium text-[#2A1810]">
      {name}
      <label className="flex items-center gap-2 text-xs font-semibold text-[#7C5D4F]">
        <Checkbox
          data-testid={`admin-addon-${addonId}`}
          checked={available}
          onCheckedChange={(c) => toggle.mutate(Boolean(c))}
        />
        Disponível
      </label>
    </label>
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

export function AdminMenuManager({ menu }: { menu?: MenuResponse }) {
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
      {menu.categories.map((cat) => {
        const products = menu.products.filter((p) => p.category_id === cat.id);
        const addons = menu.addons.filter((a) => a.category_id === cat.id);
        if (products.length === 0) return null;
        return (
          <section key={cat.id} data-testid={`admin-category-${cat.id}`}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading text-base font-extrabold text-[#2A1810]">{cat.name}</h3>
              {addons.length > 0 && <CategoryAddonPrice categoryId={cat.id} addonPrice={cat.addon_price} />}
            </div>
            <div className="space-y-2">
              {products.map((p) => (
                <ProductRow key={p.id} product={p} />
              ))}
              {addons.length > 0 && (
                <div className="space-y-1 rounded-2xl border border-dashed border-[#E8DDD5] p-2">
                  <p className="px-1 text-xs font-bold uppercase tracking-wide text-[#7C5D4F]">Adicionais da categoria</p>
                  {addons.map((a) => (
                    <AddonRow key={a.id} addonId={a.id} name={a.name} available={a.available} />
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

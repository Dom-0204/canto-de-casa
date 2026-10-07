import { useEffect, useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/lib/cart";
import { brl } from "@/lib/format";
import type { Addon, Product } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ProductCustomizerSheetProps {
  product: Product | null;
  addons: Addon[];
  addonPrice: number;
  open: boolean;
  onClose: () => void;
}

export function ProductCustomizerSheet({ product, addons, addonPrice, open, onClose }: ProductCustomizerSheetProps) {
  const { addItem } = useCart();
  const [sizeId, setSizeId] = useState<string | null>(null);
  const [checkedAddons, setCheckedAddons] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product && open) {
      setSizeId(product.sizes[0]?.id ?? null);
      setCheckedAddons([]);
      setNotes("");
      setQuantity(1);
    }
  }, [product, open]);

  const size = useMemo(() => product?.sizes.find((s) => s.id === sizeId) ?? null, [product, sizeId]);
  const addonTotal = checkedAddons.length * addonPrice;
  const total = ((size?.price ?? 0) + addonTotal) * quantity;

  const handleAdd = () => {
    if (!product || !size) return;
    addItem(
      {
        productId: product.id,
        productName: product.name,
        sizeId: size.id,
        sizeName: size.name,
        addons: checkedAddons.map((id) => {
          const addon = addons.find((a) => a.id === id);
          return { id, name: addon?.name ?? "", price: addonPrice };
        }),
        unitPrice: Number((size.price + addonTotal).toFixed(2)),
        notes: notes.trim(),
      },
      quantity,
    );
    toast.success(`${product.name} adicionado à sacola`);
    onClose();
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="max-h-[92svh] overflow-y-auto rounded-t-3xl px-4 pb-5 pt-4">
        {product && (
          <>
            <SheetHeader className="p-0 text-left">
              <SheetTitle data-testid="customizer-title" className="font-heading text-xl font-extrabold text-[#2A1810]">
                {product.name}
              </SheetTitle>
              <SheetDescription className="text-sm leading-snug">{product.description}</SheetDescription>
            </SheetHeader>

            {product.sizes.length > 1 && (
              <section className="mt-4">
                <h4 className="text-sm font-bold text-[#2A1810]">Escolha o tamanho</h4>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {product.sizes.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      data-testid={`size-option-${s.id}`}
                      onClick={() => setSizeId(s.id)}
                      className={cn(
                        "flex min-h-[52px] flex-col items-start justify-center rounded-2xl border-2 px-3 py-2 text-left transition-colors",
                        sizeId === s.id ? "border-[#D9381E] bg-[#FEF3C7]" : "border-[#E8DDD5] bg-card",
                      )}
                    >
                      <span className="text-sm font-bold text-[#2A1810]">{s.name}</span>
                      <span className="text-sm font-extrabold text-[#D9381E]">{brl(s.price)}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {addons.length > 0 && (
              <section className="mt-4">
                <h4 className="text-sm font-bold text-[#2A1810]">
                  Adicionais{" "}
                  {addonPrice > 0 && (
                    <span className="font-medium text-[#7C5D4F]">(+{brl(addonPrice)} cada)</span>
                  )}
                </h4>
                <div className="mt-2 space-y-1.5">
                  {addons
                    .filter((a) => a.available)
                    .map((a) => (
                      <label
                        key={a.id}
                        data-testid={`addon-option-${a.id}`}
                        className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E8DDD5] bg-card px-3 py-2"
                      >
                        <span className="flex items-center gap-3 text-sm font-medium text-[#2A1810]">
                          <Checkbox
                            data-testid={`addon-checkbox-${a.id}`}
                            checked={checkedAddons.includes(a.id)}
                            onCheckedChange={(c) =>
                              setCheckedAddons((prev) => (c ? [...prev, a.id] : prev.filter((x) => x !== a.id)))
                            }
                          />
                          {a.name}
                        </span>
                        {addonPrice > 0 && <span className="text-sm font-bold text-green-700">+{brl(addonPrice)}</span>}
                      </label>
                    ))}
                </div>
              </section>
            )}

            <section className="mt-4">
              <h4 className="text-sm font-bold text-[#2A1810]">Alguma observação?</h4>
              <Textarea
                data-testid="customizer-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: sem cebola, bem passada..."
                className="mt-2 min-h-[72px] border-[#E8DDD5] bg-card"
                maxLength={200}
              />
            </section>

            <div className="sticky bottom-0 mt-4 flex items-center gap-3 bg-gradient-to-t from-white via-white to-transparent pb-1 pt-3">
              <div className="flex items-center gap-0.5 rounded-full border border-[#E8DDD5] bg-card p-1">
                <button
                  type="button"
                  data-testid="qty-decrease"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[#D9381E] transition-colors disabled:opacity-30"
                  aria-label="Diminuir quantidade"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span data-testid="qty-value" className="w-6 text-center text-base font-bold text-[#2A1810]">
                  {quantity}
                </span>
                <button
                  type="button"
                  data-testid="qty-increase"
                  onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[#D9381E] transition-colors"
                  aria-label="Aumentar quantidade"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <Button
                type="button"
                data-testid="add-to-cart-button"
                onClick={handleAdd}
                disabled={!size}
                className="h-12 flex-1 rounded-full bg-[#D9381E] text-base font-bold shadow-lg shadow-[#D9381E]/30 transition-transform active:scale-95"
              >
                Adicionar · {brl(total)}
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

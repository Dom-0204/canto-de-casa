import { useState } from "react";
import { Loader2, Ticket, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiPost } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { errorDetail } from "@/lib/errors";
import { brl } from "@/lib/format";
import type { CouponValidation } from "@/lib/types";

// Cupom na sacola/checkout: valida contra o servidor, mostra o desconto e
// permite remover. O desconto exibido é recalculado do subtotal atual; o
// servidor revalida no momento de criar o pedido (fonte da verdade).
export function CouponBox({ subtotal }: { subtotal: number }) {
  const { coupon, setCoupon, clearCoupon, discount } = useCart();
  const [input, setInput] = useState("");
  const [checking, setChecking] = useState(false);

  const minNotMet = coupon !== null && subtotal < coupon.min_order;

  const apply = async () => {
    const code = input.trim().toUpperCase();
    if (code.length < 3) return toast.error("Digite o código do cupom");
    setChecking(true);
    try {
      const res = await apiPost<CouponValidation>("/coupons/validate", {
        code,
        subtotal: Number(subtotal.toFixed(2)),
      });
      setCoupon({ code: res.code, type: res.type, value: res.value, min_order: res.min_order });
      setInput("");
      toast.success(`Cupom ${res.code} aplicado!`);
    } catch (err) {
      toast.error(errorDetail(err, "Cupom inválido"));
    } finally {
      setChecking(false);
    }
  };

  if (coupon) {
    return (
      <div
        data-testid="coupon-chip"
        className={
          minNotMet
            ? "flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-900"
            : "flex items-center justify-between gap-3 rounded-2xl border border-green-300 bg-green-50 p-3 text-sm font-semibold text-green-800"
        }
      >
        <span className="flex min-w-0 items-center gap-2">
          <Ticket className="h-4 w-4 shrink-0" />
          <span className="truncate">Cupom {coupon.code}</span>
          {minNotMet ? (
            <span className="truncate font-normal">— pedido mínimo de {brl(coupon.min_order)}</span>
          ) : (
            <span data-testid="coupon-discount-value" className="shrink-0 font-extrabold">
              −{brl(discount)}
            </span>
          )}
        </span>
        <button
          type="button"
          data-testid="coupon-remove"
          onClick={() => {
            clearCoupon();
            toast.success("Cupom removido");
          }}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/5"
          aria-label="Remover cupom"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2" data-testid="coupon-box">
      <Input
        data-testid="coupon-input"
        value={input}
        onChange={(e) => setInput(e.target.value.toUpperCase())}
        placeholder="Tem cupom? Digite o código"
        className="h-12 flex-1 rounded-full border-[#E8DDD5] bg-card font-semibold"
        autoCapitalize="characters"
      />
      <Button
        type="button"
        data-testid="coupon-apply-button"
        disabled={checking}
        onClick={() => void apply()}
        variant="outline"
        className="h-12 rounded-full border-[#E8DDD5] px-5 font-bold text-[#D9381E]"
      >
        {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : "Aplicar"}
      </Button>
    </div>
  );
}

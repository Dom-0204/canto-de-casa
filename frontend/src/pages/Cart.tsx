import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, Minus, Plus, ShoppingBag, Trash2, TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { BottomNavigation } from "@/components/BottomNavigation";
import { CouponBox } from "@/components/CouponBox";
import { Header } from "@/components/Header";
import { buttonVariants } from "@/components/ui/button";
import { apiGet } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { brl } from "@/lib/format";
import type { MenuResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function CartPage() {
  const cart = useCart();
  const menu = useQuery({
    queryKey: ["menu"],
    queryFn: () => apiGet<MenuResponse>("/menu"),
    staleTime: 60_000,
    retry: 1,
  });

  const productById = new Map((menu.data?.products ?? []).map((p) => [p.id, p]));
  const catalogKnown = !menu.isPending && !menu.isError;

  return (
    <div className="min-h-svh bg-[#FFFDF9] pb-28 text-[#2A1810]">
      <Header storeOpen={menu.data?.store_open} />
      <main id="main-content" className="mx-auto max-w-4xl px-4 pt-4">
        <h1 className="font-heading text-2xl font-extrabold">Sua sacola</h1>

        {cart.items.length === 0 ? (
          <div className="mt-10 flex flex-col items-center py-8 text-center" data-testid="cart-empty-state">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FEF3C7]">
              <ShoppingBag className="h-9 w-9 text-amber-600" />
            </span>
            <p className="mt-4 font-heading text-lg font-extrabold">Sua sacola está vazia</p>
            <p className="mt-1 text-sm text-[#7C5D4F]">Escolha um pastel quentinho, uma pizza ou umas esfihas.</p>
            <Link to="/" data-testid="cart-go-menu" className={cn(buttonVariants({ size: "lg" }), "mt-5 rounded-full bg-[#D9381E] font-bold text-white")}>
              <ChevronLeft className="h-4 w-4" /> Ver cardápio
            </Link>
          </div>
        ) : (
          <>
            <ul className="mt-4 space-y-3" data-testid="cart-items">
              {cart.items.map((item) => {
                const product = productById.get(item.productId);
                const unavailable = catalogKnown && (!product || !product.available);
                return (
                  <li
                    key={item.key}
                    data-testid={`cart-item-${item.productId}`}
                    className={cn(
                      "rounded-2xl border border-[#E8DDD5] bg-card p-3",
                      unavailable && "opacity-70",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold">{item.productName}</p>
                        {item.sizeName && <p className="text-xs text-[#7C5D4F]">{item.sizeName}</p>}
                        {item.addons.length > 0 && (
                          <p className="text-xs text-[#7C5D4F]">+ {item.addons.map((a) => a.name).join(", ")}</p>
                        )}
                        {item.notes && (
                          <p className="mt-0.5 inline-block rounded bg-[#FEF3C7] px-1.5 py-0.5 text-xs font-medium text-amber-900">
                            Obs: {item.notes}
                          </p>
                        )}
                        {unavailable && (
                          <p className="mt-1 flex items-center gap-1 text-xs font-bold text-red-700" data-testid="cart-item-unavailable">
                            <TriangleAlert className="h-3.5 w-3.5" /> Indisponível agora — remova para finalizar
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        data-testid={`cart-item-remove-${item.productId}`}
                        onClick={() => cart.removeItem(item.key)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#7C5D4F] transition-colors hover:bg-red-50 hover:text-red-700"
                        aria-label={`Remover ${item.productName}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-0.5 rounded-full border border-[#E8DDD5] bg-[#FFFDF9] p-0.5">
                        <button
                          type="button"
                          data-testid={`cart-item-decrease-${item.productId}`}
                          onClick={() => cart.setQuantity(item.key, item.quantity - 1)}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-[#D9381E]"
                          aria-label="Diminuir"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span data-testid={`cart-item-qty-${item.productId}`} className="w-6 text-center text-sm font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          data-testid={`cart-item-increase-${item.productId}`}
                          onClick={() => cart.setQuantity(item.key, item.quantity + 1)}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-[#D9381E]"
                          aria-label="Aumentar"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <p data-testid={`cart-item-total-${item.productId}`} className="text-sm font-extrabold text-[#D9381E]">
                        {brl(item.unitPrice * item.quantity)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4">
              <CouponBox subtotal={cart.subtotal} />
            </div>

            <div className="mt-4 rounded-2xl border border-[#E8DDD5] bg-card p-4" data-testid="cart-summary">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#7C5D4F]">Subtotal</span>
                <span data-testid="cart-subtotal" className="font-semibold">{brl(cart.subtotal)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-sm">
                <span className="text-[#7C5D4F]">Entrega</span>
                <span className="font-bold text-green-700" data-testid="cart-delivery-fee">Grátis</span>
              </div>
              {cart.discount > 0 && cart.coupon && (
                <div className="mt-1 flex items-center justify-between text-sm">
                  <span className="text-green-700">Desconto (cupom {cart.coupon.code})</span>
                  <span className="font-bold text-green-700" data-testid="cart-discount">−{brl(cart.discount)}</span>
                </div>
              )}
              <div className="mt-2 flex items-center justify-between border-t border-[#F3E8DF] pt-2">
                <span className="font-heading text-base font-extrabold">Total</span>
                <span data-testid="cart-total" className="font-heading text-xl font-extrabold text-[#D9381E]">
                  {brl(cart.subtotal - cart.discount)}
                </span>
              </div>
              <Link
                to="/checkout"
                data-testid="cart-continue-button"
                className={cn(buttonVariants({ size: "lg" }), "mt-4 h-13 w-full rounded-full bg-[#D9381E] text-base font-bold text-white shadow-lg shadow-[#D9381E]/25 transition-transform active:scale-[0.98]")}
              >
                Continuar para o pedido
              </Link>
            </div>
          </>
        )}
      </main>
      <BottomNavigation />
    </div>
  );
}

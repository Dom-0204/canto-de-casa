import { ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocation, useNavigate } from "react-router-dom";
import { useCart } from "@/lib/cart";
import { brl } from "@/lib/format";

const HIDDEN_PATHS = ["/carrinho", "/checkout", "/pedido", "/pedidos", "/admin"];

export function FloatingCartBar() {
  const { count, subtotal } = useCart();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const visible = count > 0 && !HIDDEN_PATHS.some((p) => pathname.startsWith(p));
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="fixed inset-x-4 bottom-[92px] z-30"
        >
          <button
            type="button"
            data-testid="floating-cart-bar"
            onClick={() => navigate("/carrinho")}
            className="flex h-14 w-full items-center justify-between gap-3 rounded-full bg-[#1C120C] pl-5 pr-2 text-white shadow-xl shadow-black/25 transition-transform active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[#D9381E]"
          >
            <span className="flex items-center gap-2.5" data-testid="floating-cart-summary">
              <span
                key={count}
                className="animate-cart-pulse flex h-7 items-center rounded-full bg-[#D9381E] px-2.5 text-xs font-bold"
              >
                {count} {count === 1 ? "item" : "itens"}
              </span>
              <span data-testid="floating-cart-total" className="font-heading text-base font-extrabold text-[#FBBF24]">
                {brl(subtotal)}
              </span>
            </span>
            <span className="flex h-10 items-center gap-1 rounded-full bg-[#D9381E] px-4 text-sm font-bold">
              Ver Sacola <ChevronRight className="h-4 w-4" />
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

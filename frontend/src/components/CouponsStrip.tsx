import { Ticket } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiGet } from "@/lib/api";
import { brl } from "@/lib/format";
import type { ActiveCoupon } from "@/lib/types";

function couponLabel(c: ActiveCoupon): string {
  return c.type === "percentual" ? `${c.value.toString().replace(".", ",")}% OFF` : `${brl(c.value)} OFF`;
}

// Selo de cupons ativos na home: toque copia o código para colar na sacola.
export function CouponsStrip() {
  const coupons = useQuery({
    queryKey: ["active-coupons"],
    queryFn: () => apiGet<ActiveCoupon[]>("/coupons/active"),
    staleTime: 60_000,
    retry: false,
  });
  const list = coupons.data ?? [];
  if (list.length === 0) return null;

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Cupom ${code} copiado — cole na sacola!`);
    } catch {
      toast.info(`Use o cupom ${code} na sacola`);
    }
  };

  return (
    <section className="mx-auto max-w-4xl px-4 pt-3" data-testid="coupons-strip">
      <div className="rounded-2xl border border-dashed border-amber-300 bg-[#FEF3C7]/60 p-3">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-900">
          <Ticket className="h-4 w-4" /> Cupons da casa — toque para copiar
        </p>
        <div className="scrollbar-none mt-2 flex gap-2 overflow-x-auto">
          {list.map((c) => (
            <button
              key={c.code}
              type="button"
              data-testid={`coupon-chip-${c.code}`}
              onClick={() => void copy(c.code)}
              className="flex min-h-[44px] shrink-0 flex-col items-start justify-center rounded-xl bg-card px-3 py-1.5 text-left shadow-sm transition-transform active:scale-95"
            >
              <span className="text-sm font-extrabold text-[#D9381E]">{c.code}</span>
              <span className="text-xs font-semibold text-[#7C5D4F]">
                {couponLabel(c)}
                {c.min_order > 0 ? ` · mín. ${brl(c.min_order)}` : ""}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

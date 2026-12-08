import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, ClipboardList, RefreshCcw, RotateCcw } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { BottomNavigation } from "@/components/BottomNavigation";
import { Header } from "@/components/Header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiGet } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { brl, shortDate, shortTime, STATUS_LABEL } from "@/lib/format";
import { getMyOrderIds } from "@/lib/local";
import { reorderIntoCart } from "@/lib/reorder";
import type { MenuResponse, Order } from "@/lib/types";
import { cn } from "@/lib/utils";

const BADGE_CLASS = {
  pendente: "border-amber-300 bg-amber-100 text-amber-900",
  em_preparo: "border-orange-300 bg-orange-100 text-orange-900",
  saiu_para_entrega: "border-blue-300 bg-blue-100 text-blue-900",
  entregue: "border-green-300 bg-green-100 text-green-900",
  cancelado: "border-neutral-300 bg-neutral-200 text-neutral-700",
} as const;

export default function Orders() {
  const [ids] = useState(getMyOrderIds);
  const orders = useQuery({
    queryKey: ["my-orders", ids.join(",")],
    queryFn: () => apiGet<Order[]>(`/orders?ids=${encodeURIComponent(ids.join(","))}`),
    enabled: ids.length > 0,
    refetchInterval: 15_000,
    retry: 1,
  });
  const menu = useQuery({
    queryKey: ["menu"],
    queryFn: () => apiGet<MenuResponse>("/menu"),
    staleTime: 60_000,
    retry: 1,
  });
  const { addItem } = useCart();
  const navigate = useNavigate();

  const handleReorder = (order: Order) => {
    if (!menu.data) return;
    const { added, problems } = reorderIntoCart(order, menu.data, addItem);
    if (added === 0) {
      toast.error("Nenhum item deste pedido está disponível agora");
      return;
    }
    if (problems.length > 0) {
      toast.warning("Alguns itens mudaram", { description: problems.slice(0, 3).join(" · ") });
    }
    navigate("/carrinho");
  };

  return (
    <div className="min-h-svh bg-[#FFFDF9] pb-28 text-[#2A1810]">
      <Header storeOpen={undefined} />
      <main id="main-content" className="mx-auto max-w-4xl px-4 pt-4">
        <h1 className="font-heading text-2xl font-extrabold">Meus pedidos</h1>

        {ids.length === 0 ? (
          <div className="mt-10 flex flex-col items-center py-8 text-center" data-testid="orders-empty-state">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FEF3C7]">
              <ClipboardList className="h-9 w-9 text-amber-600" />
            </span>
            <p className="mt-4 font-heading text-lg font-extrabold">Você ainda não fez pedidos</p>
            <p className="mt-1 text-sm text-[#7C5D4F]">
              Depois de pedir, seu pedido aparece aqui para acompanhar em tempo real.
            </p>
            <Link to="/" data-testid="orders-go-menu" className="mt-5 text-sm font-extrabold text-[#C83803]">
              Ver cardápio
            </Link>
          </div>
        ) : orders.isPending ? (
          <div className="mt-4 space-y-3" data-testid="orders-loading">
            {[1, 2].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : orders.isError ? (
          <div className="mt-4 rounded-2xl border border-[#E8DDD5] bg-card p-5 text-center" data-testid="orders-error">
            <p className="text-sm font-semibold">Não conseguimos carregar seus pedidos agora.</p>
            <Button
              type="button"
              data-testid="orders-error-retry"
              onClick={() => void orders.refetch()}
              className="mt-3 h-11 rounded-full bg-[#D9381E] px-5 font-bold text-white"
            >
              <RefreshCcw className="h-4 w-4" /> Tentar de novo
            </Button>
          </div>
        ) : (
          <ul className="mt-4 space-y-3" data-testid="orders-list">
            {(orders.data ?? []).map((order: Order) => (
              <li key={order.id} className="rounded-2xl border border-[#E8DDD5] bg-card p-4">
                <Link
                  to={`/pedido/${order.id}`}
                  data-testid={`order-link-${order.id}`}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-heading text-base font-extrabold">Pedido #{order.code}</p>
                      <Badge variant="outline" className={cn("rounded-full", BADGE_CLASS[order.status])} data-testid={`order-status-${order.id}`}>
                        {STATUS_LABEL[order.status]}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#7C5D4F]">
                      {shortDate(order.created_at)} às {shortTime(order.created_at)} ·{" "}
                      {order.items.map((i) => `${i.quantity}× ${i.product_name}`).join(", ")}
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#D9381E]">{brl(order.total)}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#C83803]" />
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  data-testid={`reorder-${order.id}`}
                  onClick={() => handleReorder(order)}
                  className="mt-1 h-10 rounded-full text-[#C83803] hover:bg-[#FEF3C7]"
                >
                  <RotateCcw className="h-4 w-4" /> Pedir novamente
                </Button>
              </li>
            ))}
          </ul>
        )}
      </main>
      <BottomNavigation />
    </div>
  );
}

import { RefreshCcw } from "lucide-react";
import { AdminOrderCard } from "@/components/admin/AdminOrderCard";
import { Button } from "@/components/ui/button";
import type { Order, OrderStatus } from "@/lib/types";

const KDS_COLUMNS: { key: string; title: string; testid: string; match: (s: OrderStatus) => boolean }[] = [
  { key: "novos", title: "Novos pedidos", testid: "kds-column-novos", match: (s) => s === "pendente" },
  { key: "preparo", title: "Em preparo", testid: "kds-column-preparo", match: (s) => s === "em_preparo" },
  { key: "prontos", title: "Prontos", testid: "kds-column-prontos", match: (s) => s === "saiu_para_entrega" },
  { key: "concluidos", title: "Concluídos", testid: "kds-column-concluidos", match: (s) => s === "entregue" || s === "cancelado" },
];

interface KitchenBoardProps {
  orders: Order[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  busy?: boolean;
  onStatus: (orderId: string, status: OrderStatus) => void;
}

export function KitchenBoard({ orders, isLoading, isError, onRetry, busy, onStatus }: KitchenBoardProps) {
  if (isLoading) {
    return (
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4" data-testid="kds-loading">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-48 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <div className="rounded-2xl border border-[#E8DDD5] bg-card p-5 text-center" data-testid="kds-error">
        <p className="text-sm font-semibold">Não conseguimos carregar os pedidos da cozinha.</p>
        <Button
          type="button"
          data-testid="kds-retry"
          onClick={onRetry}
          className="mt-3 h-11 rounded-full bg-[#D9381E] px-5 font-bold text-white"
        >
          <RefreshCcw className="h-4 w-4" /> Recarregar
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#7C5D4F]">Atualiza sozinho a cada 8s</p>
        <Button type="button" variant="outline" size="sm" data-testid="kds-refresh" onClick={onRetry} className="h-11 rounded-full">
          <RefreshCcw className="h-4 w-4" /> Atualizar
        </Button>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
        {KDS_COLUMNS.map((col) => {
          const colOrders = (orders ?? []).filter((o) => col.match(o.status));
          return (
            <section key={col.key} data-testid={col.testid} className="space-y-3">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#7C5D4F]">
                {col.title}
                <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] text-amber-900">
                  {colOrders.length}
                </span>
              </h3>
              {colOrders.map((order) => (
                <AdminOrderCard key={order.id} order={order} busy={busy} onStatus={onStatus} />
              ))}
              {colOrders.length === 0 && (
                <p className="rounded-2xl border border-dashed border-[#E8DDD5] p-4 text-center text-xs text-[#7C5D4F]">
                  Nada por aqui
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

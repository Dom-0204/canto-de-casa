import type { LucideIcon } from "lucide-react";
import { ChefHat, CircleDollarSign, Clock, PackageCheck, RefreshCcw, ShoppingBag, TrendingUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { apiGet } from "@/lib/api";
import { brl } from "@/lib/format";
import type { DashboardData } from "@/lib/types";
import { cn } from "@/lib/utils";

export function DashboardTab() {
  const q = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => apiGet<DashboardData>("/admin/dashboard"),
    refetchInterval: 30_000,
  });

  if (q.isPending) {
    return (
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" data-testid="dashboard-loading">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    );
  }
  if (q.isError || !q.data) {
    return (
      <div className="rounded-2xl border border-[#E8DDD5] bg-card p-5 text-center" data-testid="dashboard-error">
        <p className="text-sm font-semibold">Não conseguimos carregar a visão geral.</p>
        <Button
          type="button"
          data-testid="dashboard-retry"
          onClick={() => void q.refetch()}
          className="mt-3 h-11 rounded-full bg-[#D9381E] px-5 font-bold text-white"
        >
          <RefreshCcw className="h-4 w-4" /> Recarregar
        </Button>
      </div>
    );
  }

  const d = q.data;
  const stats: { label: string; value: string; icon: LucideIcon; testid: string; alert?: boolean }[] = [
    { label: "Faturamento hoje", value: brl(d.today_revenue), icon: CircleDollarSign, testid: "dashboard-revenue-today" },
    { label: "Pedidos hoje", value: String(d.today_orders), icon: ShoppingBag, testid: "dashboard-orders-today" },
    { label: "Ticket médio", value: brl(d.avg_ticket), icon: TrendingUp, testid: "dashboard-avg-ticket" },
    { label: "Aguardando ação", value: String(d.pending_count), icon: Clock, testid: "dashboard-pending-count", alert: d.pending_count > 0 },
    { label: "Em preparo", value: String(d.preparing_count), icon: ChefHat, testid: "dashboard-preparing-count" },
    { label: "Prontos", value: String(d.ready_count), icon: PackageCheck, testid: "dashboard-ready-count" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-base font-extrabold text-[#2A1810]">Visão geral de hoje</h2>
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-testid="dashboard-refresh"
          onClick={() => void q.refetch()}
          className="h-11 rounded-full"
        >
          <RefreshCcw className="h-4 w-4" /> Atualizar
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" aria-live="polite">
        {stats.map(({ label, value, icon: Icon, testid, alert }) => (
          <div
            key={testid}
            data-testid={testid}
            className={cn(
              "rounded-2xl border p-4 shadow-sm transition-colors",
              alert ? "border-amber-300 bg-amber-50" : "border-[#E8DDD5] bg-card",
            )}
          >
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#7C5D4F]">
              <Icon className={cn("h-4 w-4", alert && "animate-pulse text-amber-600")} /> {label}
            </p>
            <p className={cn("mt-1 font-heading text-xl font-extrabold", alert ? "text-amber-900" : "text-[#2A1810]")}>
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E8DDD5] bg-card p-4" data-testid="dashboard-top-products">
          <p className="text-xs font-bold uppercase tracking-wide text-[#7C5D4F]">Mais vendidos (7 dias)</p>
          {d.top_products.length === 0 ? (
            <p className="mt-3 text-sm text-[#7C5D4F]">Nenhuma venda nos últimos 7 dias.</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {d.top_products.map((p, i) => (
                <li key={p.name} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2 font-semibold text-[#2A1810]">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-xs font-extrabold text-amber-900">
                      {i + 1}
                    </span>
                    <span className="truncate">{p.name}</span>
                  </span>
                  <span className="shrink-0 text-xs font-bold text-[#7C5D4F]">
                    {p.qty} vendidos · {brl(p.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-[#E8DDD5] bg-card p-4" data-testid="dashboard-paused-products">
          <p className="text-xs font-bold uppercase tracking-wide text-[#7C5D4F]">Produtos pausados/esgotados</p>
          {d.paused_products.length === 0 ? (
            <p className="mt-3 text-sm text-[#7C5D4F]">Nada esgotado — cardápio completo.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {d.paused_products.map((name) => (
                <span key={name} className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700">
                  {name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

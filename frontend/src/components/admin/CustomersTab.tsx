import { useQuery } from "@tanstack/react-query";
import { Phone, RefreshCcw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiGet } from "@/lib/api";
import { brl, shortDate } from "@/lib/format";
import type { CustomerEntry } from "@/lib/types";

export function CustomersTab() {
  const q = useQuery({
    queryKey: ["admin-customers"],
    queryFn: () => apiGet<CustomerEntry[]>("/admin/customers"),
    refetchInterval: 60_000,
  });

  if (q.isPending) {
    return (
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" data-testid="customers-loading">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    );
  }
  if (q.isError) {
    return (
      <div className="rounded-2xl border border-[#E8DDD5] bg-card p-5 text-center" data-testid="customers-error">
        <p className="text-sm font-semibold">Não conseguimos carregar os clientes.</p>
        <Button
          type="button"
          data-testid="customers-retry"
          onClick={() => void q.refetch()}
          className="mt-3 h-11 rounded-full bg-[#D9381E] px-5 font-bold text-white"
        >
          <RefreshCcw className="h-4 w-4" /> Recarregar
        </Button>
      </div>
    );
  }
  const customers = q.data ?? [];
  if (customers.length === 0) {
    return (
      <div className="flex flex-col items-center py-10 text-center" data-testid="customers-empty">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FEF3C7]">
          <Users className="h-7 w-7 text-amber-600" />
        </span>
        <p className="mt-3 text-sm font-bold text-[#2A1810]">Nenhum cliente ainda</p>
        <p className="mt-1 max-w-xs text-xs text-[#7C5D4F]">
          Cada pedido aparece aqui automaticamente, identificado pelo telefone informado no checkout — sem
          cadastro obrigatório.
        </p>
      </div>
    );
  }
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs text-[#7C5D4F]">{customers.length} cliente(s) identificado(s) pelo telefone</p>
        <Button type="button" variant="outline" size="sm" data-testid="customers-refresh" onClick={() => void q.refetch()} className="h-11 rounded-full">
          <RefreshCcw className="h-4 w-4" /> Atualizar
        </Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" data-testid="admin-customers-list">
        {customers.map((c, i) => (
          <div key={c.phone} className="rounded-2xl border border-[#E8DDD5] bg-card p-4" data-testid={`customer-card-${i}`}>
            <p className="truncate font-heading text-sm font-extrabold text-[#2A1810]">{c.name}</p>
            <a
              href={`tel:${c.phone}`}
              className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C83803]"
              data-testid="customer-phone"
            >
              <Phone className="h-3.5 w-3.5" /> {c.phone}
            </a>
            <p className="mt-2 text-xs text-[#7C5D4F]" data-testid="customer-stats">
              <strong className="text-[#2A1810]">{c.orders_count}</strong> pedido(s) ·{" "}
              <strong className="text-[#D9381E]">{brl(c.total_spent)}</strong> no total
            </p>
            <p className="mt-0.5 text-xs text-[#7C5D4F]">Último pedido: {shortDate(c.last_order)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

import { formatDistanceToNowStrict } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Banknote, Bike, CreditCard, MapPin, Phone, QrCode, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { brl, PAYMENT_LABEL, STATUS_LABEL } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const NEXT_STATUS: Partial<Record<OrderStatus, { status: OrderStatus; label: string; testid: string }>> = {
  pendente: { status: "em_preparo", label: "Aceitar / Em preparo", testid: "admin-action-prepare" },
  em_preparo: { status: "saiu_para_entrega", label: "Saiu para entrega", testid: "admin-action-dispatch" },
  saiu_para_entrega: { status: "entregue", label: "Marcar entregue", testid: "admin-action-complete" },
};

const BADGE_CLASS: Record<OrderStatus, string> = {
  pendente: "border-amber-300 bg-amber-100 text-amber-900",
  em_preparo: "border-orange-300 bg-orange-100 text-orange-900",
  saiu_para_entrega: "border-blue-300 bg-blue-100 text-blue-900",
  entregue: "border-green-300 bg-green-100 text-green-900",
  cancelado: "border-neutral-300 bg-neutral-200 text-neutral-700",
};

function statusBadgeLabel(order: Order): string {
  if (order.fulfillment === "retirada") {
    if (order.status === "saiu_para_entrega") return "Pronto p/ retirada";
    if (order.status === "entregue") return "Retirado";
  }
  return STATUS_LABEL[order.status];
}

function PaymentIcon({ method }: { method: Order["payment_method"] }) {
  if (method === "pix") return <QrCode className="h-4 w-4 text-green-600" />;
  if (method === "dinheiro") return <Banknote className="h-4 w-4 text-[#7C5D4F]" />;
  return <CreditCard className="h-4 w-4 text-[#7C5D4F]" />;
}

interface AdminOrderCardProps {
  order: Order;
  busy?: boolean;
  onStatus: (orderId: string, status: OrderStatus) => void;
}

export function AdminOrderCard({ order, busy, onStatus }: AdminOrderCardProps) {
  const next = NEXT_STATUS[order.status];
  const elapsed = formatDistanceToNowStrict(new Date(order.created_at), { addSuffix: true, locale: ptBR });
  const waitMinutes = (Date.now() - new Date(order.created_at).getTime()) / 60_000;
  const overdue = waitMinutes >= 15 && (order.status === "pendente" || order.status === "em_preparo");
  const openStatus = order.status !== "entregue" && order.status !== "cancelado";
  return (
    <article
      data-testid={`admin-order-card-${order.id}`}
      className={
        overdue
          ? "rounded-2xl border border-red-300 bg-card p-4 shadow-sm ring-2 ring-red-100"
          : "rounded-2xl border border-[#F3E8DF] bg-card p-4 shadow-sm"
      }
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-heading text-base font-extrabold text-[#2A1810]">Pedido #{order.code}</p>
        <Badge variant="outline" className={cn("rounded-full", BADGE_CLASS[order.status])} data-testid="admin-order-status">
          {statusBadgeLabel(order)}
        </Badge>
      </div>
      <p
        className={cn("mt-0.5 flex items-center gap-1 text-xs", overdue ? "font-bold text-red-600" : "text-[#7C5D4F]")}
        data-testid="admin-order-elapsed"
      >
        {elapsed}
        {overdue && <span data-testid="admin-order-overdue">· 15+ min esperando</span>}
      </p>

      <div className="mt-2 space-y-0.5 text-sm">
        <p className="font-bold text-[#2A1810]">
          {order.customer_name}{" "}
          <a href={`tel:${order.customer_phone}`} className="ml-1 inline-flex items-center gap-1 font-medium text-[#C83803]">
            <Phone className="h-3.5 w-3.5" /> {order.customer_phone}
          </a>
        </p>
        <p className="flex items-start gap-1.5 text-[13px] text-[#7C5D4F]">
          {order.fulfillment === "entrega" ? <Bike className="mt-0.5 h-4 w-4 shrink-0" /> : null}
          {order.fulfillment === "entrega" && order.address ? (
            <span>
              {order.address.street}, {order.address.number} — {order.address.district}
              {order.address.complement ? ` (${order.address.complement})` : ""}
              {order.address.reference ? ` — Ref: ${order.address.reference}` : ""}
            </span>
          ) : (
            <span>Retirada na loja</span>
          )}
          {order.fulfillment === "entrega" && <MapPin className="sr-only" />}
        </p>
      </div>

      <ul className="mt-3 space-y-1.5 rounded-xl bg-[#FFF8EE] p-3 text-sm" data-testid="admin-order-items">
        {order.items.map((item, idx) => (
          <li key={`${item.product_id}-${idx}`}>
            <p className="font-semibold text-[#2A1810]">
              {item.quantity}× {item.product_name}
              {item.size_name ? <span className="font-normal text-[#7C5D4F]"> · {item.size_name}</span> : null}
            </p>
            {item.addons.length > 0 && (
              <p className="text-[13px] text-[#7C5D4F]">
                + {item.addons.map((a) => a.name).join(", ")}
              </p>
            )}
            {item.notes && (
              <p className="mt-0.5 inline-block rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[13px] font-medium text-amber-900">
                Obs: {item.notes}
              </p>
            )}
          </li>
        ))}
      </ul>

      {order.notes && (
        <p
          className="mt-2 inline-block rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[13px] font-medium text-amber-900"
          data-testid="admin-order-notes"
        >
          Obs geral: {order.notes}
        </p>
      )}

      {order.coupon_code && order.discount > 0 && (
        <p className="mt-1 text-xs font-bold text-green-700" data-testid="admin-order-coupon">
          Cupom {order.coupon_code}: −{brl(order.discount)}
        </p>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-1.5 text-[#7C5D4F]">
          <PaymentIcon method={order.payment_method} />
          {PAYMENT_LABEL[order.payment_method]}
          {order.change_for != null && <span className="font-semibold">· troco p/ {brl(order.change_for)}</span>}
        </span>
        <span data-testid="admin-order-total" className="font-heading text-base font-extrabold text-[#D9381E]">
          {brl(order.total)}
        </span>
      </div>

      {next && (
        <Button
          type="button"
          data-testid={`${next.testid}-${order.id}`}
          disabled={busy}
          onClick={() => onStatus(order.id, next.status)}
          className="mt-3 h-11 w-full rounded-full bg-[#D9381E] font-bold text-white transition-transform active:scale-[0.98]"
        >
          {order.fulfillment === "retirada" && next.status === "saiu_para_entrega" ? "Marcar pronto" : next.label}
        </Button>
      )}
      {openStatus && (
        <Button
          type="button"
          data-testid={`admin-action-cancel-${order.id}`}
          disabled={busy}
          onClick={() => onStatus(order.id, "cancelado")}
          variant="ghost"
          className="mt-1.5 h-10 w-full rounded-full text-red-700 hover:bg-red-50 hover:text-red-800"
        >
          <XCircle className="h-4 w-4" /> Cancelar pedido
        </Button>
      )}
    </article>
  );
}

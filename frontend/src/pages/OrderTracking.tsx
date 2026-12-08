import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy, Flame, MessageCircle, RefreshCcw, RotateCcw } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Header } from "@/components/Header";
import { BottomNavigation } from "@/components/BottomNavigation";
import { OrderTimeline } from "@/components/OrderTimeline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet } from "@/lib/api";
import { brl, PAYMENT_LABEL, shortDate, STATUS_LABEL } from "@/lib/format";
import type { MenuResponse, Order } from "@/lib/types";
import { useCart } from "@/lib/cart";
import { reorderIntoCart } from "@/lib/reorder";
import { orderMessage, storeWhatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const BADGE_CLASS = {
  pendente: "border-amber-300 bg-amber-100 text-amber-900",
  em_preparo: "border-orange-300 bg-orange-100 text-orange-900",
  saiu_para_entrega: "border-blue-300 bg-blue-100 text-blue-900",
  entregue: "border-green-300 bg-green-100 text-green-900",
  cancelado: "border-neutral-300 bg-neutral-200 text-neutral-700",
} as const;

export default function OrderTracking() {
  const { id } = useParams<{ id: string }>();
  const [copied, setCopied] = useState(false);
  const [qrOk, setQrOk] = useState(true);

  const order = useQuery({
    queryKey: ["order", id],
    queryFn: () => apiGet<Order>(`/orders/${id}`),
    enabled: Boolean(id),
    refetchInterval: 10_000,
    retry: 1,
  });
  const menu = useQuery({
    queryKey: ["menu"],
    queryFn: () => apiGet<MenuResponse>("/menu"),
    staleTime: 60_000,
    retry: false,
  });
  const whatsapp = menu.data?.whatsapp ?? "";
  const { addItem } = useCart();
  const navigate = useNavigate();

  const handleReorder = () => {
    if (!order.data || !menu.data) return;
    const { added, problems } = reorderIntoCart(order.data, menu.data, addItem);
    if (added === 0) {
      toast.error("Nenhum item deste pedido está disponível agora");
      return;
    }
    if (problems.length > 0) {
      toast.warning("Alguns itens mudaram", { description: problems.slice(0, 3).join(" · ") });
    }
    navigate("/carrinho");
  };

  const copyPix = async () => {
    if (!order.data?.pix_payload) return;
    try {
      await navigator.clipboard.writeText(order.data.pix_payload);
      setCopied(true);
      toast.success("Código Pix copiado!");
    } catch {
      toast.error("Não foi possível copiar o código");
    }
  };

  return (
    <div className="min-h-svh bg-[#FFFDF9] pb-28 text-[#2A1810]">
      <Header storeOpen={menu.data?.store_open} />
      <main id="main-content" className="mx-auto max-w-4xl space-y-4 px-4 pt-4">
        {order.isPending && (
          <div className="flex flex-col items-center py-16" data-testid="tracking-loading">
            <Flame className="h-9 w-9 animate-pulse text-[#D9381E]" />
            <p className="mt-3 text-sm text-[#7C5D4F]">Carregando seu pedido...</p>
          </div>
        )}

        {order.isError && (
          <Card data-testid="tracking-error">
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="font-heading text-lg font-extrabold">Pedido não encontrado</p>
              <p className="text-sm text-[#7C5D4F]">Confira o link ou fale com a gente pelo WhatsApp.</p>
              <Link to="/" data-testid="tracking-error-home" className="text-sm font-semibold text-[#C83803]">
                Voltar ao cardápio
              </Link>
            </CardContent>
          </Card>
        )}

        {order.data && (
          <>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h1 data-testid="tracking-order-code" className="font-heading text-2xl font-extrabold">
                  Pedido #{order.data.code}
                </h1>
                <p className="text-xs text-[#7C5D4F]">
                  {shortDate(order.data.created_at)} · atualiza sozinho a cada 10s
                </p>
              </div>
              <Badge
                variant="outline"
                data-testid="tracking-status-badge"
                className={cn("rounded-full", BADGE_CLASS[order.data.status])}
              >
                {STATUS_LABEL[order.data.status]}
              </Badge>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-base font-extrabold">Obrigado, {order.data.customer_name.split(" ")[0]}!</CardTitle>
              </CardHeader>
              <CardContent>
                <OrderTimeline status={order.data.status} fulfillment={order.data.fulfillment} />
              </CardContent>
            </Card>

            {order.data.pix_payload && order.data.status !== "cancelado" && (
              <Card className="border-green-200" data-testid="pix-payment-card">
                <CardHeader>
                  <CardTitle className="font-heading text-base font-extrabold text-green-800">
                    Pague com Pix para confirmar
                  </CardTitle>
                  <p className="text-xs text-[#7C5D4F]">
                    Escaneie o QR Code ou copie o código — o valor de {brl(order.data.total)} já vem preenchido. O
                    preparo começa após a confirmação do pagamento pela loja.
                  </p>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-3">
                  {qrOk && (
                    <img
                      src={`/api/orders/${order.data.id}/pix.svg`}
                      alt="QR Code do Pix"
                      width={180}
                      height={180}
                      data-testid="pix-qr-image"
                      onError={() => setQrOk(false)}
                      className="h-44 w-44 rounded-2xl border border-green-200 bg-white p-2"
                    />
                  )}
                  <p
                    data-testid="pix-code-text"
                    className="w-full break-all rounded-xl bg-[#FFF8EE] p-3 font-mono text-[11px] leading-relaxed text-[#2A1810]"
                  >
                    {order.data.pix_payload}
                  </p>
                  <Button
                    type="button"
                    data-testid="pix-copy-button"
                    onClick={() => void copyPix()}
                    className="h-12 w-full rounded-full bg-green-600 font-bold text-white transition-transform active:scale-[0.98] hover:bg-green-700"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Código copiado!" : "Copiar código Pix"}
                  </Button>
                </CardContent>
              </Card>
            )}

            {whatsapp && order.data.status !== "entregue" && (
              <a
                href={storeWhatsappLink(whatsapp, orderMessage(order.data))}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="order-whatsapp-button"
                className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] text-base font-extrabold text-white shadow-lg shadow-[#25D366]/30 transition-transform active:scale-[0.98]"
              >
                <MessageCircle className="h-5 w-5" /> Falar com a loja no WhatsApp
              </a>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-base font-extrabold">Detalhes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm" data-testid="tracking-details">
                <ul className="space-y-1.5">
                  {order.data.items.map((item, idx) => (
                    <li key={`${item.product_id}-${idx}`}>
                      <p className="font-semibold">
                        {item.quantity}× {item.product_name}
                        {item.size_name ? <span className="font-normal text-[#7C5D4F]"> · {item.size_name}</span> : null}
                      </p>
                      {item.addons.length > 0 && (
                        <p className="text-[13px] text-[#7C5D4F]">+ {item.addons.map((a) => a.name).join(", ")}</p>
                      )}
                      {item.notes && (
                        <p className="inline-block rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[13px] font-medium text-amber-900">
                          Obs: {item.notes}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="space-y-0.5 border-t border-[#F3E8DF] pt-2 text-[13px] text-[#7C5D4F]">
                  <p>
                    {order.data.fulfillment === "entrega"
                      ? order.data.address
                        ? `Entrega: ${order.data.address.street}, ${order.data.address.number} — ${order.data.address.district}`
                        : "Entrega"
                      : "Retirada na loja"}
                  </p>
                  <p>
                    Pagamento: {PAYMENT_LABEL[order.data.payment_method]}
                    {order.data.change_for != null ? ` — troco para ${brl(order.data.change_for)}` : ""}
                  </p>
                  {order.data.notes && <p>Obs: {order.data.notes}</p>}
                </div>
                {order.data.discount > 0 && order.data.coupon_code && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-green-700">Cupom {order.data.coupon_code}</span>
                    <span className="font-bold text-green-700" data-testid="tracking-discount">−{brl(order.data.discount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-[#F3E8DF] pt-2">
                  <span className="font-heading text-base font-extrabold">Total</span>
                  <span data-testid="tracking-total" className="font-heading text-xl font-extrabold text-[#D9381E]">
                    {brl(order.data.total)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {order.data.fiscal_summary && order.data.status !== "cancelado" && (
              <Card className="border-[#E8DDD5]" data-testid="nfce-fiscal-card">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="font-heading text-base font-extrabold">
                      Cupom Fiscal (NFC-e Modelo 65)
                    </CardTitle>
                    <Badge
                      variant="outline"
                      className={
                        order.data.fiscal_summary.status === "autorizada"
                          ? "border-green-300 bg-green-100 text-green-900"
                          : "border-amber-300 bg-amber-100 text-amber-900"
                      }
                    >
                      {order.data.fiscal_summary.status === "autorizada"
                        ? "Autorizada SEFAZ"
                        : "Contingência Offline (tpEmis 9)"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
                  <img
                    src={`/api/orders/${order.data.id}/nfce-qr.svg`}
                    alt="QR Code NFC-e"
                    width={128}
                    height={128}
                    className="h-32 w-32 shrink-0 rounded-xl border border-[#E8DDD5] bg-white p-1.5"
                  />
                  <div className="w-full space-y-1.5 text-xs text-[#7C5D4F]">
                    <p className="font-semibold text-[#2A1810]">
                      NFC-e nº {order.data.fiscal_summary.numero} · Série {order.data.fiscal_summary.serie}
                    </p>
                    {order.data.fiscal_summary.chave_acesso && (
                      <p className="break-all font-mono text-[11px]">
                        Chave: {order.data.fiscal_summary.chave_acesso}
                      </p>
                    )}
                    <div className="rounded-lg bg-[#FFF8EE] p-2 text-[11px]">
                      <p>
                        Produção Própria (CFOP 5101):{" "}
                        <strong className="text-[#2A1810]">
                          {brl(order.data.fiscal_summary.total_producao_propria)}
                        </strong>
                      </p>
                      <p>
                        Revenda c/ ST (CFOP 5405):{" "}
                        <strong className="text-[#2A1810]">
                          {brl(order.data.fiscal_summary.total_revenda_st)}
                        </strong>
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="flex gap-2">
              <Link
                to="/"
                data-testid="tracking-new-order"
                className="h-12 flex-1 rounded-full border border-[#E8DDD5] bg-card text-center text-sm font-extrabold leading-[3rem] text-[#2A1810]"
              >
                Fazer novo pedido
              </Link>
              <Button
                type="button"
                variant="outline"
                data-testid="tracking-reorder"
                onClick={handleReorder}
                className="h-12 rounded-full border-[#E8DDD5] px-4 text-sm font-extrabold text-[#2A1810]"
              >
                <RotateCcw className="h-4 w-4" /> Pedir novamente
              </Button>
              <Button
                type="button"
                variant="outline"
                data-testid="tracking-refresh"
                onClick={() => void order.refetch()}
                className="h-12 w-12 rounded-full border-[#E8DDD5] p-0"
                aria-label="Atualizar status"
              >
                <RefreshCcw className="h-4 w-4" />
              </Button>
            </div>
          </>
        )}
      </main>
      <BottomNavigation />
    </div>
  );
}

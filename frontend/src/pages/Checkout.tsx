import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, Bike, CreditCard, QrCode, ShoppingBag, Store, TriangleAlert } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { BottomNavigation } from "@/components/BottomNavigation";
import { CouponBox } from "@/components/CouponBox";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { errorDetail } from "@/lib/errors";
import { brl, maskPhone, PAYMENT_LABEL } from "@/lib/format";
import { rememberOrderId } from "@/lib/local";
import type { MenuResponse, Order, OrderCreatePayload, PaymentMethod } from "@/lib/types";
import { cn } from "@/lib/utils";

function loadContact(): { name: string; phone: string } {
  try {
    const raw = localStorage.getItem("canto-contact");
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") {
      const p = parsed as { name?: unknown; phone?: unknown };
      return {
        name: typeof p.name === "string" ? p.name : "",
        phone: typeof p.phone === "string" ? p.phone : "",
      };
    }
  } catch {
    // ignore
  }
  return { name: "", phone: "" };
}

const PAYMENTS: { id: PaymentMethod; label: string; hint: string; icon: typeof QrCode }[] = [
  { id: "pix", label: "Pix", hint: "QR Code e copia e cola na hora", icon: QrCode },
  { id: "dinheiro", label: "Dinheiro", hint: "Informe se precisa de troco", icon: Banknote },
  { id: "cartao_credito", label: "Cartão de crédito", hint: "Maquininha na entrega", icon: CreditCard },
  { id: "cartao_debito", label: "Cartão de débito", hint: "Maquininha na entrega", icon: CreditCard },
];

export default function Checkout() {
  const cart = useCart();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const contact = useMemo(loadContact, []);

  const [name, setName] = useState(contact.name);
  const [phone, setPhone] = useState(contact.phone);
  const [fulfillment, setFulfillment] = useState<"entrega" | "retirada">("entrega");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [district, setDistrict] = useState("");
  const [complement, setComplement] = useState("");
  const [reference, setReference] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("pix");
  const [changeFor, setChangeFor] = useState("");
  const [notes, setNotes] = useState("");
  const [attempted, setAttempted] = useState(false);

  const menu = useQuery({
    queryKey: ["menu"],
    queryFn: () => apiGet<MenuResponse>("/menu"),
    staleTime: 60_000,
    retry: 1,
  });
  const storeOpen = menu.data?.store_open ?? true;

  const nameError = attempted && name.trim().length < 2;
  const phoneError = attempted && phone.replace(/\D/g, "").length < 10;
  const addressError = attempted && fulfillment === "entrega" && (!street.trim() || !number.trim() || !district.trim());

  const submit = useMutation({
    mutationFn: (payload: OrderCreatePayload) => apiPost<Order>("/orders", payload),
    onSuccess: (order) => {
      rememberOrderId(order.id);
      try {
        localStorage.setItem("canto-contact", JSON.stringify({ name, phone }));
      } catch {
        // ignore
      }
      cart.clear();
      cart.clearCoupon();
      toast.success(`Pedido #${order.code} enviado para a cozinha!`);
      navigate(`/pedido/${order.id}`, { replace: true });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        void qc.invalidateQueries({ queryKey: ["menu"] });
      }
      toast.error(errorDetail(err, "Não foi possível enviar o pedido"));
    },
  });

  const handleSubmit = () => {
    setAttempted(true);
    if (name.trim().length < 2) return toast.error("Informe seu nome");
    if (phone.replace(/\D/g, "").length < 10) return toast.error("Informe um telefone válido com DDD");
    if (fulfillment === "entrega" && (!street.trim() || !number.trim() || !district.trim()))
      return toast.error("Preencha o endereço completo para a entrega");
    if (cart.items.length === 0) return toast.error("Sua sacola está vazia");

    const parsedChange = changeFor.trim() === "" ? null : Number(changeFor);
    submit.mutate({
      customer_name: name.trim(),
      customer_phone: phone.trim(),
      fulfillment,
      address:
        fulfillment === "entrega"
          ? {
              street: street.trim(),
              number: number.trim(),
              district: district.trim(),
              complement: complement.trim(),
              reference: reference.trim(),
            }
          : null,
      payment_method: payment,
      change_for: payment === "dinheiro" ? parsedChange : null,
      notes: notes.trim(),
      coupon_code: cart.coupon?.code ?? null,
      items: cart.items.map((i) => ({
        product_id: i.productId,
        size_id: i.sizeId,
        addon_ids: i.addons.map((a) => a.id),
        quantity: i.quantity,
        notes: i.notes,
      })),
    });
  };

  return (
    <div className="min-h-svh bg-[#FFFDF9] pb-28 text-[#2A1810]">
      <Header storeOpen={menu.data?.store_open} />
      <main id="main-content" className="mx-auto max-w-4xl space-y-4 px-4 pt-4">
        <h1 className="font-heading text-2xl font-extrabold">Finalizar pedido</h1>

        {cart.items.length === 0 ? (
          <Card data-testid="checkout-empty">
            <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
              <ShoppingBag className="h-10 w-10 text-amber-600" />
              <p className="font-bold">Sua sacola está vazia</p>
              <Link to="/" className="text-sm font-semibold text-[#C83803]">Voltar ao cardápio</Link>
            </CardContent>
          </Card>
        ) : (
          <>
            {menu.data && !storeOpen && (
              <div
                data-testid="checkout-closed-alert"
                className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800"
              >
                <TriangleAlert className="h-5 w-5 shrink-0" />
                A loja está fechada agora — não dá para enviar pedidos. Volte quando abrirmos!
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-base font-extrabold">Seus dados</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ck-name">Nome</Label>
                  <Input
                    id="ck-name"
                    data-testid="input-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Como podemos chamar você?"
                    className="h-12 border-[#E8DDD5]"
                    autoComplete="name"
                  />
                  {nameError && <p className="text-xs font-semibold text-red-700">Informe seu nome</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ck-phone">Telefone / WhatsApp</Label>
                  <Input
                    id="ck-phone"
                    data-testid="input-phone"
                    value={phone}
                    onChange={(e) => setPhone(maskPhone(e.target.value))}
                    placeholder="(11) 98888-7777"
                    inputMode="tel"
                    className="h-12 border-[#E8DDD5]"
                    autoComplete="tel"
                  />
                  {phoneError && <p className="text-xs font-semibold text-red-700">Telefone inválido</p>}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-base font-extrabold">Como você quer receber?</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                {(
                  [
                    { id: "entrega", label: "Entrega", hint: "Grátis, na sua casa", icon: Bike, testid: "checkout-fulfillment-entrega" },
                    { id: "retirada", label: "Retirada na loja", hint: "Passa e pega quentinho", icon: Store, testid: "checkout-fulfillment-retirada" },
                  ] as const
                ).map(({ id, label, hint, icon: Icon, testid }) => (
                  <button
                    key={id}
                    type="button"
                    data-testid={testid}
                    onClick={() => setFulfillment(id)}
                    aria-pressed={fulfillment === id}
                    className={cn(
                      "flex min-h-[72px] flex-col items-start justify-center gap-0.5 rounded-2xl border-2 p-3 text-left transition-colors",
                      fulfillment === id ? "border-[#D9381E] bg-[#FEF3C7]" : "border-[#E8DDD5] bg-card",
                    )}
                  >
                    <span className="flex items-center gap-1.5 text-sm font-extrabold">
                      <Icon className="h-4 w-4 text-[#D9381E]" /> {label}
                    </span>
                    <span className="text-xs text-[#7C5D4F]">{hint}</span>
                  </button>
                ))}
              </CardContent>
            </Card>

            {fulfillment === "entrega" && (
              <Card data-testid="checkout-address-form">
                <CardHeader>
                  <CardTitle className="font-heading text-base font-extrabold">Endereço de entrega</CardTitle>
                  <p className="text-xs text-[#7C5D4F]">Entrega grátis para toda a cidade.</p>
                </CardHeader>
                <CardContent className="grid grid-cols-6 gap-3">
                  <div className="col-span-4 space-y-1.5">
                    <Label htmlFor="ck-street">Rua</Label>
                    <Input id="ck-street" data-testid="input-street" value={street} onChange={(e) => setStreet(e.target.value)} placeholder="Rua das Flores" className="h-12 border-[#E8DDD5]" autoComplete="street-address" />
                  </div>
                  <div className="col-span-2 space-y-1.5">
                    <Label htmlFor="ck-number">Número</Label>
                    <Input id="ck-number" data-testid="input-number" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="123" inputMode="numeric" className="h-12 border-[#E8DDD5]" />
                  </div>
                  <div className="col-span-3 space-y-1.5">
                    <Label htmlFor="ck-district">Bairro</Label>
                    <Input id="ck-district" data-testid="input-district" value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="Centro" className="h-12 border-[#E8DDD5]" />
                  </div>
                  <div className="col-span-3 space-y-1.5">
                    <Label htmlFor="ck-complement">Complemento</Label>
                    <Input id="ck-complement" data-testid="input-complement" value={complement} onChange={(e) => setComplement(e.target.value)} placeholder="Apto 101 (opcional)" className="h-12 border-[#E8DDD5]" />
                  </div>
                  <div className="col-span-6 space-y-1.5">
                    <Label htmlFor="ck-reference">Ponto de referência</Label>
                    <Input id="ck-reference" data-testid="input-reference" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Perto da praça, portão azul..." className="h-12 border-[#E8DDD5]" />
                  </div>
                  {addressError && <p className="col-span-6 text-xs font-semibold text-red-700">Preencha rua, número e bairro</p>}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-base font-extrabold">Pagamento</CardTitle>
                <p className="text-xs text-[#7C5D4F]">Você paga na entrega (ou na retirada).</p>
              </CardHeader>
              <CardContent className="space-y-2" role="radiogroup" aria-label="Método de pagamento">
                {PAYMENTS.map(({ id, label, hint, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={payment === id}
                    data-testid={`payment-option-${id}`}
                    onClick={() => setPayment(id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition-colors",
                      payment === id ? "border-[#D9381E] bg-[#FEF3C7]" : "border-[#E8DDD5] bg-card",
                    )}
                  >
                    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", id === "pix" ? "bg-green-100" : "bg-[#FFF8EE]")}>
                      <Icon className={cn("h-5 w-5", id === "pix" && "text-green-700", id !== "pix" && "text-[#7C5D4F]")} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-extrabold">{label}</span>
                      <span className="block text-xs text-[#7C5D4F]">
                        {id === "pix" && payment === "pix" ? "O QR Code aparece depois de enviar o pedido" : hint}
                      </span>
                    </span>
                  </button>
                ))}
                {payment === "dinheiro" && (
                  <div className="space-y-1.5 pt-1" data-testid="checkout-change-field">
                    <Label htmlFor="ck-change">Precisa de troco para quanto?</Label>
                    <Input
                      id="ck-change"
                      data-testid="input-change-for"
                      value={changeFor}
                      onChange={(e) => setChangeFor(e.target.value)}
                      placeholder="Ex: 50 (deixe em branco se não precisar)"
                      inputMode="numeric"
                      className="h-12 border-[#E8DDD5]"
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-base font-extrabold">Resumo do pedido</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1 text-sm" data-testid="checkout-summary-items">
                  {cart.items.map((item) => (
                    <li key={item.key} className="flex justify-between gap-3">
                      <span className="text-[#2A1810]">
                        {item.quantity}× {item.productName}
                        {item.sizeName ? <span className="text-[#7C5D4F]"> · {item.sizeName}</span> : null}
                      </span>
                      <span className="font-semibold">{brl(item.unitPrice * item.quantity)}</span>
                    </li>
                  ))}
                </ul>
                {cart.discount > 0 && cart.coupon && (
                  <div className="mt-2 flex items-center justify-between text-sm">
                    <span className="text-green-700">Desconto (cupom {cart.coupon.code})</span>
                    <span className="font-bold text-green-700" data-testid="checkout-discount">−{brl(cart.discount)}</span>
                  </div>
                )}
                <div className="mt-3">
                  <CouponBox subtotal={cart.subtotal} />
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#F3E8DF] pt-3">
                  <span className="font-heading text-base font-extrabold">Total {fulfillment === "entrega" ? "(entrega grátis)" : "(retirada)"}</span>
                  <span data-testid="checkout-total" className="font-heading text-xl font-extrabold text-[#D9381E]">
                    {brl(cart.subtotal - cart.discount)}
                  </span>
                </div>
                <Textarea
                  data-testid="textarea-order-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Alguma observação para a cozinha? (opcional)"
                  className="mt-3 min-h-[64px] border-[#E8DDD5] bg-card"
                  maxLength={300}
                />
              </CardContent>
            </Card>

            <Button
              type="button"
              data-testid="checkout-submit-button"
              disabled={submit.isPending || !storeOpen}
              onClick={handleSubmit}
              className="h-14 w-full rounded-full bg-[#D9381E] text-base font-extrabold shadow-lg shadow-[#D9381E]/30 transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              {submit.isPending ? "Enviando..." : `Enviar pedido · ${PAYMENT_LABEL[payment]}`}
            </Button>
          </>
        )}
      </main>
      <BottomNavigation />
    </div>
  );
}

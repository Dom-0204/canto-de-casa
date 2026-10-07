import { Bike, CheckCircle2, Flame, ReceiptText, XCircle } from "lucide-react";
import { motion } from "motion/react";
import type { Fulfillment, OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

interface StepDef {
  status: OrderStatus;
  label: string;
  retiradaLabel?: string;
  icon: typeof Flame;
  hint?: string;
  retiradaHint?: string;
}

const STEPS: StepDef[] = [
  { status: "pendente", label: "Pedido recebido", icon: ReceiptText, hint: "A cozinha já viu seu pedido" },
  { status: "em_preparo", label: "Em preparo", icon: Flame, hint: "Sua comida está ficando pronta..." },
  {
    status: "saiu_para_entrega",
    label: "Saiu para entrega",
    retiradaLabel: "Pronto para retirada",
    icon: Bike,
    hint: "A caminho do seu endereço",
    retiradaHint: "Já pode passar na loja",
  },
  { status: "entregue", label: "Entregue", retiradaLabel: "Retirado", icon: CheckCircle2 },
];

const ORDER_INDEX: OrderStatus[] = ["pendente", "em_preparo", "saiu_para_entrega", "entregue"];

export function OrderTimeline({ status, fulfillment }: { status: OrderStatus; fulfillment: Fulfillment }) {
  if (status === "cancelado") {
    return (
      <div
        data-testid="order-cancelled"
        className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800"
      >
        <XCircle className="h-6 w-6 shrink-0" />
        <p className="text-sm font-semibold">
          Este pedido foi cancelado. Fale com a loja pelo WhatsApp se tiver qualquer dúvida.
        </p>
      </div>
    );
  }
  const current = ORDER_INDEX.indexOf(status);
  return (
    <ol className="relative" data-testid="order-timeline">
      {STEPS.map((step, i) => {
        const Icon = step.icon;
        const done = i < current;
        const active = i === current;
        const label = fulfillment === "retirada" && step.retiradaLabel ? step.retiradaLabel : step.label;
        const hint = fulfillment === "retirada" && step.retiradaHint ? step.retiradaHint : step.hint;
        return (
          <li key={step.status} className="relative flex gap-3 pb-6 last:pb-0" data-testid={`tracking-step-${step.status}`}>
            {i < STEPS.length - 1 && (
              <span
                className={cn(
                  "absolute left-[17px] top-10 h-[calc(100%-40px)] w-0.5 rounded",
                  done ? "bg-green-500" : "bg-[#E8DDD5]",
                )}
              />
            )}
            <span
              className={cn(
                "z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2",
                done && "border-green-500 bg-green-500 text-white",
                active && "border-[#D9381E] bg-[#FEF3C7] text-[#D9381E]",
                !done && !active && "border-[#E8DDD5] bg-card text-[#8C7368]",
              )}
            >
              {done ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <Icon className="h-4 w-4" strokeWidth={active ? 2.4 : 2} />
              )}
            </span>
            <div className="pt-1.5">
              <p
                className={cn(
                  "text-sm font-bold",
                  !done && !active ? "text-[#8C7368]" : "text-[#2A1810]",
                )}
              >
                {label}
                {active && i < 3 && (
                  <motion.span
                    animate={{ opacity: [1, 0.35, 1] }}
                    transition={{ repeat: Infinity, duration: 1.4 }}
                    data-testid="pulsing-dot"
                    className="ml-2 inline-block h-2 w-2 rounded-full bg-[#D9381E] align-middle"
                  />
                )}
              </p>
              {active && hint && <p className="text-xs text-[#7C5D4F]">{hint}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

import { Moon } from "lucide-react";

export function ClosedBanner() {
  return (
    <div
      data-testid="closed-banner"
      className="mx-auto flex max-w-4xl items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
    >
      <Moon className="h-5 w-5 shrink-0" />
      <p>
        <strong>Loja fechada agora.</strong> Você pode ver o cardápio — os pedidos abrem assim que a
        cozinha voltar.
      </p>
    </div>
  );
}

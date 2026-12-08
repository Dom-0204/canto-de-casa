import { ClipboardList, Flame, LayoutDashboard, Search, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";

interface HeaderProps {
  storeOpen: boolean | undefined;
  search?: string;
  onSearchChange?: (value: string) => void;
}

export function Header({ storeOpen, search, onSearchChange }: HeaderProps) {
  const { pathname } = useLocation();
  const { count } = useCart();

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-50 focus-visible:rounded-full focus-visible:bg-white focus-visible:px-4 focus-visible:py-2 focus-visible:font-bold"
      >
        Pular para o conteúdo principal
      </a>
      <header className="sticky top-0 z-30 border-b border-[#F3E8DF] bg-[#FFFDF9]/95 px-4 pb-3 pt-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#D9381E] to-[#A82810] text-white shadow-md shadow-[#D9381E]/25"
            >
              <Flame className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="font-heading text-lg font-extrabold leading-tight tracking-tight text-[#2A1810]">
                Canto de Casa
              </p>
              <p className="truncate text-xs text-[#7C5D4F]">Pastelaria · Pizzaria · Esfiheria</p>
            </div>
          </div>
          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-1 rounded-full border border-[#E8DDD5] bg-white/80 p-1 shadow-sm md:flex"
          >
            {[
              { to: "/", label: "Cardápio", icon: UtensilsCrossed, end: true },
              { to: "/carrinho", label: "Sacola", icon: ShoppingBag, end: true },
              { to: "/pedidos", label: "Pedidos", icon: ClipboardList, end: false },
              { to: "/admin", label: "Painel", icon: LayoutDashboard, end: true },
            ].map(({ to, label, icon: Icon, end }) => {
              const active = end ? pathname === to : pathname.startsWith(to);
              return (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:ring-[#D9381E]",
                    active
                      ? "bg-[#D9381E] text-white"
                      : "text-[#7C5D4F] hover:bg-[#FFF4EE] hover:text-[#2A1810]",
                  )}
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  <span>{label}</span>
                  {to === "/carrinho" && count > 0 && (
                    <span
                      data-testid="header-cart-badge"
                      aria-label={`${count} item${count === 1 ? "" : "s"} na sacola`}
                      className={cn(
                        "flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-extrabold",
                        active ? "bg-white text-[#D9381E]" : "bg-[#D9381E] text-white",
                      )}
                    >
                      {count}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
          <span
            data-testid="store-status-badge"
            role="status"
            aria-live="polite"
            className={cn(
              "flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-bold",
              storeOpen === undefined
                ? "bg-muted text-muted-foreground"
                : storeOpen
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800",
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                storeOpen === undefined
                  ? "bg-muted-foreground/40"
                  : storeOpen
                    ? "bg-green-500"
                    : "bg-red-500",
              )}
            />
            {storeOpen === undefined ? "..." : storeOpen ? "Aberta" : "Fechada"}
          </span>
        </div>
        {onSearchChange !== undefined && (
          <div className="relative mx-auto mt-3 max-w-5xl">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C5D4F]"
            />
            <Input
              data-testid="menu-search-input"
              value={search ?? ""}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar no cardápio..."
              className="h-11 rounded-full border-[#E8DDD5] bg-card pl-10 text-base focus-visible:ring-2 focus-visible:ring-[#D9381E]"
              type="search"
              enterKeyHint="search"
            />
          </div>
        )}
      </header>
    </>
  );
}

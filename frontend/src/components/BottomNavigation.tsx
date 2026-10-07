import type { LucideIcon } from "lucide-react";
import { ClipboardList, LayoutDashboard, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";

interface NavItem {
  to: string;
  testId: string;
  label: string;
  icon: LucideIcon;
  badge?: boolean;
  exact?: boolean;
}

const ITEMS: NavItem[] = [
  { to: "/", testId: "bottom-nav-menu", label: "Cardápio", icon: UtensilsCrossed, exact: true },
  { to: "/carrinho", testId: "bottom-nav-carrinho", label: "Sacola", icon: ShoppingBag, badge: true },
  { to: "/pedidos", testId: "bottom-nav-pedidos", label: "Pedidos", icon: ClipboardList },
  { to: "/admin", testId: "bottom-nav-admin", label: "Painel", icon: LayoutDashboard },
];

export function BottomNavigation() {
  const { pathname } = useLocation();
  const { count } = useCart();
  return (
    <nav
      data-testid="bottom-navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#F3E8DF] bg-white/95 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-xl"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex max-w-4xl items-stretch justify-around">
        {ITEMS.map(({ to, testId, label, icon: Icon, badge, exact }) => {
          const active = exact ? pathname === to : pathname.startsWith(to);
          return (
            <NavLink
              key={to}
              to={to}
              data-testid={testId}
              className={cn(
                "flex min-h-[64px] min-w-[64px] flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition-colors",
                active ? "text-[#D9381E]" : "text-[#8C7368]",
              )}
            >
              <span className="relative">
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                {badge && count > 0 && (
                  <span
                    key={count}
                    data-testid="cart-badge"
                    className="animate-cart-pulse absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D9381E] px-1 text-[10px] font-bold text-white"
                  >
                    {count}
                  </span>
                )}
              </span>
              {label}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

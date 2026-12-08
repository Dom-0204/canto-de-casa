import { ClipboardList, LayoutDashboard, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useCart } from "@/lib/cart";
import { MeniscusTabBar, type MeniscusItem } from "@/components/ui/meniscus-liquid-tab-bar";

const routes = ["/", "/carrinho", "/pedidos", "/admin"] as const;

export function BottomNavigation() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { count } = useCart();
  const currentIndex =
    pathname === "/"
      ? 0
      : pathname === "/carrinho" || pathname.startsWith("/carrinho/")
        ? 1
        : pathname === "/pedidos" ||
            pathname.startsWith("/pedidos/") ||
            pathname.startsWith("/pedido/")
          ? 2
          : pathname === "/admin" || pathname.startsWith("/admin/")
            ? 3
            : 0;
  const items: MeniscusItem[] = [
    {
      label: "Cardápio",
      icon: <UtensilsCrossed aria-hidden="true" size={24} strokeWidth={2} />,
      accent: "#D9381E",
      testId: "bottom-nav-menu",
    },
    {
      label: "Sacola",
      icon: <ShoppingBag aria-hidden="true" size={24} strokeWidth={2} />,
      accent: "#EA580C",
      badge: count > 0 ? count : undefined,
      testId: "bottom-nav-carrinho",
    },
    {
      label: "Pedidos",
      icon: <ClipboardList aria-hidden="true" size={24} strokeWidth={2} />,
      accent: "#D97706",
      testId: "bottom-nav-pedidos",
    },
    {
      label: "Painel",
      icon: <LayoutDashboard aria-hidden="true" size={24} strokeWidth={2} />,
      accent: "#8B1D0E",
      testId: "bottom-nav-admin",
    },
  ];

  return (
    <div
      data-testid="bottom-navigation"
      className="fixed inset-x-3 bottom-3 z-40 flex justify-center md:hidden"
    >
      <MeniscusTabBar
        items={items}
        currentIndex={currentIndex}
        onChange={(idx) => navigate(routes[idx])}
        ariaLabel="Navegação principal do Canto de Casa"
      />
    </div>
  );
}

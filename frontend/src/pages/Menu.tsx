import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bike, Flame, RefreshCcw, SearchX } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { MenuResponse, Product } from "@/lib/types";
import { BottomNavigation } from "@/components/BottomNavigation";
import { CategoryChips } from "@/components/CategoryChips";
import { ClosedBanner } from "@/components/ClosedBanner";
import { CouponsStrip } from "@/components/CouponsStrip";
import { FloatingCartBar } from "@/components/FloatingCartBar";
import { Header } from "@/components/Header";
import { ProductCard } from "@/components/ProductCard";
import { ProductCustomizerSheet } from "@/components/ProductCustomizerSheet";
import { Button } from "@/components/ui/button";

export default function Menu() {
  const [activeCategory, setActiveCategory] = useState("todos");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);

  const menu = useQuery({
    queryKey: ["menu"],
    queryFn: () => apiGet<MenuResponse>("/menu"),
    staleTime: 60_000,
    retry: 1,
  });

  const categories = menu.data?.categories ?? [];
  const products = menu.data?.products ?? [];
  const query = search.trim().toLowerCase();

  const grouped = useMemo(() => {
    const visible = activeCategory === "todos" ? categories : categories.filter((c) => c.id === activeCategory);
    return visible
      .map((category) => ({
        category,
        products: products.filter(
          (p) =>
            p.category_id === category.id &&
            (!query || p.name.toLowerCase().includes(query) || p.description.toLowerCase().includes(query)),
        ),
      }))
      .filter((g) => g.products.length > 0);
  }, [categories, products, activeCategory, query]);

  const sheetAddons = selected ? (menu.data?.addons ?? []).filter((a) => a.category_id === selected.category_id) : [];
  const sheetAddonPrice = selected ? (categories.find((c) => c.id === selected.category_id)?.addon_price ?? 0) : 0;

  return (
    <div className="min-h-svh bg-[#FFFDF9] pb-28 text-[#2A1810]">
      <Header storeOpen={menu.data?.store_open} search={search} onSearchChange={setSearch} />

      <div className="mx-auto max-w-4xl px-4 pt-3">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#8B1D0E] via-[#A82810] to-[#C83803] p-5 text-white">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FEF08A]">
            Feito na hora, do jeitinho de casa
          </p>
          <h1 className="mt-1 max-w-[220px] font-heading text-2xl font-extrabold leading-tight">
            Pastéis, pizzas e esfihas quentinhos
          </h1>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
            <span className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5" data-testid="hero-free-delivery">
              <Bike className="h-3.5 w-3.5" /> Entrega grátis
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1.5">Pronto em ~20 min</span>
            <span className="rounded-full bg-[#FEF08A] px-3 py-1.5 text-[#7F1D1D]">Retire na loja</span>
          </div>
          <Flame className="pointer-events-none absolute -bottom-8 -right-5 h-36 w-36 text-white/10" />
        </section>

        <CouponsStrip />

        {menu.data && !menu.data.store_open && <div className="mt-3"><ClosedBanner /></div>}

        {!menu.isError && (
          <div className="mt-1">
            <CategoryChips categories={categories} active={activeCategory} onChange={setActiveCategory} />
          </div>
        )}

        {menu.isLoading && (
          <div className="mt-4 space-y-3" data-testid="menu-loading-skeleton">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex gap-3 rounded-2xl border border-[#E8DDD5] bg-card p-3">
                <div className="h-24 w-24 animate-pulse rounded-xl bg-muted" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-full animate-pulse rounded bg-muted" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        )}

        {menu.isError && (
          <div className="mt-4 rounded-2xl border border-[#E8DDD5] bg-card p-5 text-center" data-testid="menu-error-state">
            <p className="text-sm font-semibold text-[#2A1810]">Não conseguimos carregar o cardápio agora.</p>
            <p className="mt-1 text-xs text-[#7C5D4F]">Confira sua conexão e tente de novo.</p>
            <Button
              type="button"
              data-testid="menu-error-retry"
              onClick={() => void menu.refetch()}
              className="mt-3 h-11 rounded-full bg-[#D9381E] px-5 font-bold text-white"
            >
              <RefreshCcw className="h-4 w-4" /> Recarregar
            </Button>
          </div>
        )}

        {!menu.isLoading && !menu.isError && grouped.length === 0 && (
          <div className="mt-6 flex flex-col items-center py-10 text-center" data-testid="menu-empty-search">
            <SearchX className="h-10 w-10 text-[#C83803]" />
            <p className="mt-3 text-sm font-bold">Nada encontrado para "{search}"</p>
            <p className="mt-1 text-xs text-[#7C5D4F]">Tente buscar por "pizza", "pastel" ou "esfiha".</p>
          </div>
        )}

        <div className="mt-2 space-y-6">
          {grouped.map(({ category, products: catProducts }) => (
            <section key={category.id}>
              <h2
                data-testid={`menu-section-${category.id}`}
                className="mb-2 mt-2 flex items-center gap-2 font-heading text-lg font-extrabold"
              >
                {category.name}
                {category.addon_price > 0 && (
                  <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-amber-900">
                    Adicionais +R$ {category.addon_price.toFixed(2).replace(".", ",")}
                  </span>
                )}
              </h2>
              <div className="space-y-3">
                {catProducts.map((product, idx) => (
                  <ProductCard key={product.id} product={product} index={idx} onOpen={setSelected} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <FloatingCartBar />
      <BottomNavigation />

      <ProductCustomizerSheet
        product={selected}
        addons={sheetAddons}
        addonPrice={sheetAddonPrice}
        open={selected !== null}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bike, RefreshCcw, SearchX, Sparkles } from "lucide-react";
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
  const featuredProduct =
    products.find((product) => product.id === "pg-completo") ??
    products.find((product) => product.category_id === "pasteis-gigantes" && product.image) ??
    products.find((product) => product.image);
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

      <main id="main-content" className="mx-auto max-w-5xl px-4 pt-3">
        <section className="grid gap-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#23120B] via-[#7E1B0E] to-[#D9381E] p-5 text-white md:grid-cols-[1.25fr_0.75fr] md:p-8">
          <div className="flex flex-col items-start justify-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold">
              <Sparkles aria-hidden="true" className="h-4 w-4 text-[#FEF08A]" />
              Sabor de casa, feito na hora
            </p>
            <h1 className="mt-4 max-w-xl font-heading text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Pastéis gigantes e muito mais.
            </h1>
            <a
              href="#cardapio-lista"
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-white px-5 text-sm font-extrabold text-[#7E1B0E] transition-transform hover:-translate-y-0.5 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[#D9381E]"
            >
              Ver cardápio
            </a>
            <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold">
              <span className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5" data-testid="hero-free-delivery">
                <Bike aria-hidden="true" className="h-3.5 w-3.5" /> Entrega grátis
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1.5">Pronto em ~20 min</span>
              <span className="rounded-full bg-[#FEF08A] px-3 py-1.5 text-[#7F1D1D]">Retire na loja</span>
            </div>
          </div>
          {featuredProduct?.image && (
            <div className="relative hidden min-h-64 overflow-hidden rounded-2xl md:block">
              <img
                src={featuredProduct.image}
                alt={featuredProduct.name}
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#23120B]/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/60 bg-white/95 p-3 text-[#2A1810] shadow-lg">
                <p className="text-xs font-semibold text-[#7C5D4F]">Carro-chefe</p>
                <p className="mt-0.5 font-heading text-sm font-extrabold">Pastel Gigante Completo</p>
              </div>
            </div>
          )}
        </section>

        <CouponsStrip />

        {menu.data && !menu.data.store_open && <div className="mt-3"><ClosedBanner /></div>}

        <div id="cardapio-lista" className="mt-1 scroll-mt-32">
          {!menu.isError && (
            <CategoryChips categories={categories} active={activeCategory} onChange={setActiveCategory} />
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
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {catProducts.map((product, idx) => (
                    <ProductCard key={product.id} product={product} index={idx} onOpen={setSelected} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </main>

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

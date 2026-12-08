import { Plus } from "lucide-react";
import { motion } from "motion/react";
import { brl } from "@/lib/format";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
  index?: number;
  onOpen: (product: Product) => void;
}

export function ProductCard({ product, index = 0, onOpen }: ProductCardProps) {
  const fromPrice = product.sizes.length
    ? Math.min(...product.sizes.map((s) => s.price))
    : 0;
  const hasSizes = product.sizes.length > 1;
  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.05, 0.35), duration: 0.35, ease: "easeOut" }}
      className="flex gap-3 rounded-2xl border border-[#E8DDD5] bg-card p-3 shadow-sm"
      data-testid={`product-card-${product.id}`}
    >
      {product.image && (
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className={cn(
            "h-24 w-24 shrink-0 rounded-xl object-cover",
            !product.available && "opacity-50 grayscale",
          )}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="font-heading text-[15px] font-bold leading-snug text-[#2A1810]">{product.name}</h3>
        <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-[#7C5D4F]">{product.description}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          {product.available ? (
            <p className="leading-tight">
              {hasSizes && (
                <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#7C5D4F]">
                  A partir de
                </span>
              )}
              <span className="text-base font-extrabold text-[#D9381E]">{brl(fromPrice)}</span>
            </p>
          ) : (
            <span
              data-testid="product-sold-out"
              className="rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-bold text-red-700"
            >
              Esgotado
            </span>
          )}
          <button
            type="button"
            data-testid={`product-add-${product.id}`}
            onClick={() => onOpen(product)}
            disabled={!product.available}
            className={cn(
              "flex h-11 items-center gap-1 rounded-full px-4 text-sm font-bold shadow-md transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-[#D9381E]",
              product.available
                ? "bg-[#D9381E] text-white shadow-[#D9381E]/25"
                : "cursor-not-allowed bg-muted text-muted-foreground shadow-none",
            )}
          >
            <Plus className="h-4 w-4" /> Adicionar
          </button>
        </div>
      </div>
    </motion.article>
  );
}

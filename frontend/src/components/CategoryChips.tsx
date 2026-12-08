import type { LucideIcon } from "lucide-react";
import { Citrus, Coffee, Croissant, Flame, Pizza, Sparkles, Utensils, UtensilsCrossed } from "lucide-react";
import { motion } from "motion/react";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  "pasteis-gigantes": Flame,
  pasteis: Flame,
  pizzas: Pizza,
  esfihas: Utensils,
  calzones: Croissant,
  sucos: Citrus,
  bebidas: Coffee,
  diversos: UtensilsCrossed,
  doces: Sparkles,
};

interface CategoryChipsProps {
  categories: Category[];
  active: string;
  onChange: (id: string) => void;
}

export function CategoryChips({ categories, active, onChange }: CategoryChipsProps) {
  const chips = [
    { id: "todos", name: "Tudo", icon: UtensilsCrossed },
    ...categories.map((c) => ({ id: c.id, name: c.name, icon: ICONS[c.id] ?? UtensilsCrossed })),
  ];
  return (
    <div
      data-testid="category-chips"
      className="scrollbar-none sticky top-[124px] z-20 -mx-4 overflow-x-auto bg-[#FFFDF9]/95 px-4 py-2 backdrop-blur-xl"
    >
      <div className="flex w-max gap-2">
        {chips.map((chip) => {
          const selected = active === chip.id;
          const Icon = chip.icon;
          return (
            <button
              key={chip.id}
              type="button"
              data-testid={`category-chip-${chip.id}`}
              onClick={() => onChange(chip.id)}
              className={cn(
                "relative flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:ring-[#D9381E]",
                selected ? "text-white" : "border border-[#E8DDD5] bg-card text-[#2A1810]",
              )}
            >
              {selected && (
                <motion.span
                  layoutId="activeCategoryIndicator"
                  className="absolute inset-0 rounded-full bg-[#D9381E]"
                  transition={{ type: "spring", damping: 25, stiffness: 300 }}
                />
              )}
              <Icon className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{chip.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

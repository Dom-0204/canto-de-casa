import { useId, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface MeniscusItem {
  label: string;
  icon: ReactNode;
  accent: string;
  badge?: number;
  testId?: string;
}

export interface MeniscusTabBarProps {
  items: MeniscusItem[];
  currentIndex: number;
  onChange: (index: number) => void;
  ariaLabel: string;
  className?: string;
}

export function MeniscusTabBar({
  items,
  currentIndex,
  onChange,
  ariaLabel,
  className,
}: MeniscusTabBarProps) {
  const instanceId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "w-full max-w-[440px] rounded-[28px] border border-white/80 bg-white/90 p-1.5 shadow-lg backdrop-blur-xl",
        className,
      )}
    >
      <div className="flex items-stretch gap-1">
        {items.map((item, index) => {
          const active = index === currentIndex;

          return (
            <button
              key={item.label}
              type="button"
              data-testid={item.testId}
              aria-current={active ? "page" : undefined}
              onClick={() => onChange(index)}
              className={cn(
                "relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[22px] px-1 py-2 text-[11px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[#D9381E]",
                active ? "text-[#2A1810]" : "text-[#8C7368] hover:bg-black/[0.03]",
              )}
              style={{ color: active ? item.accent : undefined }}
            >
              {active && (
                <motion.span
                  layoutId={`meniscus-tab-indicator-${instanceId}`}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[22px] border"
                  style={{
                    backgroundColor: `${item.accent}14`,
                    borderColor: `${item.accent}30`,
                    color: item.accent,
                  }}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 360, damping: 30 }
                  }
                >
                  <span className="absolute left-1/2 top-1 h-1 w-7 -translate-x-1/2 rounded-full bg-current" />
                </motion.span>
              )}
              <span aria-hidden="true" className="relative z-10 flex h-6 w-6 items-center justify-center">
                {item.icon}
              </span>
              <span className="relative z-10 flex items-center gap-1">
                {item.label}
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    role="status"
                    aria-label={`${item.badge} item${item.badge === 1 ? "" : "s"} na sacola`}
                    className="absolute -right-4 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white"
                    style={{ backgroundColor: item.accent }}
                  >
                    {item.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

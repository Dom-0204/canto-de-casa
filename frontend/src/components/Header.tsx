import { Flame, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface HeaderProps {
  storeOpen: boolean | undefined;
  search?: string;
  onSearchChange?: (value: string) => void;
}

export function Header({ storeOpen, search, onSearchChange }: HeaderProps) {
  return (
    <header className="border-b border-[#F3E8DF] bg-[#FFFDF9]/95 px-4 pb-3 pt-3 backdrop-blur-xl">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#D9381E] to-[#A82810] text-white shadow-md shadow-[#D9381E]/25">
            <Flame className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="font-heading text-lg font-extrabold leading-tight tracking-tight text-[#2A1810]">
              Canto de Casa
            </p>
            <p className="truncate text-xs text-[#7C5D4F]">Pastelaria · Pizzaria · Esfiheria</p>
          </div>
        </div>
        <span
          data-testid="store-status-badge"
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
              storeOpen === undefined ? "bg-muted-foreground/40" : storeOpen ? "bg-green-500" : "bg-red-500",
            )}
          />
          {storeOpen === undefined ? "..." : storeOpen ? "Aberta" : "Fechada"}
        </span>
      </div>
      {onSearchChange !== undefined && (
        <div className="relative mx-auto mt-3 max-w-4xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C5D4F]" />
          <Input
            data-testid="menu-search-input"
            value={search ?? ""}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar no cardápio..."
            className="h-11 rounded-full border-[#E8DDD5] bg-card pl-10 text-base"
            type="search"
            enterKeyHint="search"
          />
        </div>
      )}
    </header>
  );
}

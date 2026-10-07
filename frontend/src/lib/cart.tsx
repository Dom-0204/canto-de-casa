// Cart state with localStorage persistence — an accidental reload must never
// wipe the customer's order. Items merge when product+size+addons+notes match.
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

export interface CartAddon {
  id: string;
  name: string;
  price: number;
}

export interface CartItem {
  key: string;
  productId: string;
  productName: string;
  sizeId: string | null;
  sizeName: string;
  addons: CartAddon[];
  unitPrice: number;
  quantity: number;
  notes: string;
}

interface CartContextValue {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "key" | "quantity">, quantity: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clear: () => void;
  count: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "canto-de-casa-cart-v1";

function buildKey(productId: string, sizeId: string | null, addons: CartAddon[], notes: string): string {
  const addonIds = addons
    .map((a) => a.id)
    .sort()
    .join(",");
  return [productId, sizeId ?? "", addonIds, notes.trim().toLowerCase()].join("|");
}

function load(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage blocked — cart still works in memory
    }
  }, [items]);

  const value = useMemo<CartContextValue>(() => {
    const addItem: CartContextValue["addItem"] = (item, quantity) => {
      const key = buildKey(item.productId, item.sizeId, item.addons, item.notes);
      setItems((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) => (i.key === key ? { ...i, quantity: Math.min(i.quantity + quantity, 99) } : i));
        }
        return [...prev, { ...item, key, quantity }];
      });
    };
    const setQuantity: CartContextValue["setQuantity"] = (key, quantity) => {
      setItems((prev) =>
        quantity <= 0
          ? prev.filter((i) => i.key !== key)
          : prev.map((i) => (i.key === key ? { ...i, quantity: Math.min(quantity, 99) } : i)),
      );
    };
    const removeItem: CartContextValue["removeItem"] = (key) => {
      setItems((prev) => prev.filter((i) => i.key !== key));
    };
    const clear = () => setItems([]);
    return {
      items,
      addItem,
      setQuantity,
      removeItem,
      clear,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((s, i) => s + i.unitPrice * i.quantity, 0),
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart precisa do CartProvider");
  return ctx;
}

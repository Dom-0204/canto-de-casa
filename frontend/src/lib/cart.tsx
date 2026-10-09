// Cart state with localStorage persistence — an accidental reload must never
// wipe the customer's order. Items merge when product+size+addons+notes match.
// The applied coupon rides along (code + rule), persisted too, so it survives
// navigation between sacola and checkout; the server re-validates at order time.
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { CouponType } from "./types";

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

export interface AppliedCoupon {
  code: string;
  type: CouponType;
  value: number;
  min_order: number;
}

interface CartContextValue {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "key" | "quantity">, quantity: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clear: () => void;
  count: number;
  subtotal: number;
  coupon: AppliedCoupon | null;
  setCoupon: (coupon: AppliedCoupon) => void;
  clearCoupon: () => void;
  discount: number;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "canto-de-casa-cart-v1";
const COUPON_KEY = "canto-de-casa-coupon-v1";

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

function loadCoupon(): AppliedCoupon | null {
  try {
    const raw = localStorage.getItem(COUPON_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") {
      const c = parsed as Partial<AppliedCoupon>;
      if (typeof c.code === "string" && (c.type === "percentual" || c.type === "fixo") && typeof c.value === "number") {
        return { code: c.code, type: c.type, value: c.value, min_order: typeof c.min_order === "number" ? c.min_order : 0 };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(load);
  const [coupon, setCouponState] = useState<AppliedCoupon | null>(loadCoupon);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage blocked — cart still works in memory
    }
  }, [items]);

  useEffect(() => {
    try {
      if (coupon) localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
      else localStorage.removeItem(COUPON_KEY);
    } catch {
      // ignore
    }
  }, [coupon]);

  const value = useMemo<CartContextValue>(() => {
    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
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
    const setCoupon: CartContextValue["setCoupon"] = (c) => setCouponState(c);
    const clearCoupon = () => setCouponState(null);
    const discount = !coupon
      ? 0
      : subtotal < coupon.min_order
        ? 0
        : coupon.type === "percentual"
          ? Math.round(subtotal * coupon.value) / 100
          : Math.min(coupon.value, subtotal);
    return {
      items,
      addItem,
      setQuantity,
      removeItem,
      clear,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal,
      coupon,
      setCoupon,
      clearCoupon,
      discount,
    };
  }, [items, coupon]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart precisa do CartProvider");
  return ctx;
}

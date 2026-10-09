// "Pedir novamente": reconstrói a sacola com preços/disponibilidade ATUAIS.
// Nada é enviado sozinho — o cliente revisa a sacola antes de finalizar.
import type { CartItem } from "./cart";
import type { CartAddon } from "./cart";
import type { Addon, Category, Order, Product } from "./types";

export interface ReorderResult {
  added: number;
  problems: string[];
}

export function reorderIntoCart(
  order: Order,
  menu: { categories: Category[]; products: Product[]; addons: Addon[] },
  addItem: (item: Omit<CartItem, "key" | "quantity">, quantity: number) => void,
): ReorderResult {
  const problems: string[] = [];
  let added = 0;
  for (const item of order.items) {
    const product = menu.products.find((p) => p.id === item.product_id);
    if (!product || !product.available) {
      problems.push(`${item.product_name} não está mais disponível`);
      continue;
    }
    const size =
      product.sizes.find((s) => s.id === item.size_id) ??
      product.sizes.find((s) => s.name === item.size_name) ??
      product.sizes[0];
    if (!size) {
      problems.push(`${item.product_name}: tamanho indisponível`);
      continue;
    }
    const category = menu.categories.find((c) => c.id === product.category_id);
    const addonPrice = category?.addon_price ?? 0;
    const addons: CartAddon[] = [];
    for (const a of item.addons) {
      const current = menu.addons.find((x) => x.id === a.id);
      if (current && current.available && current.category_id === product.category_id && addonPrice > 0) {
        addons.push({ id: current.id, name: current.name, price: addonPrice });
      } else {
        problems.push(`${product.name}: adicional "${a.name}" indisponível`);
      }
    }
    const unitPrice = Number((size.price + addons.reduce((sum, x) => sum + x.price, 0)).toFixed(2));
    addItem(
      {
        productId: product.id,
        productName: product.name,
        sizeId: size.id,
        sizeName: size.name,
        addons,
        unitPrice,
        notes: item.notes,
      },
      item.quantity,
    );
    added += 1;
  }
  return { added, problems };
}

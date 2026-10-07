import { brl, STATUS_LABEL } from "./format";
import type { Order } from "./types";

export function storeWhatsappLink(number: string, text: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function orderMessage(order: Order): string {
  const lines = [
    `Pedido #${order.code} - Canto de Casa`,
    `Cliente: ${order.customer_name}`,
    "",
    ...order.items.map((i) => {
      const size = i.size_name ? ` (${i.size_name})` : "";
      const addons = i.addons.length ? ` + ${i.addons.map((a) => a.name).join(", ")}` : "";
      const notes = i.notes ? ` [obs: ${i.notes}]` : "";
      return `- ${i.quantity}x ${i.product_name}${size}${addons}${notes}`;
    }),
    "",
    `Total: ${brl(order.total)}`,
    `Status: ${STATUS_LABEL[order.status]}`,
  ];
  return lines.join("\n");
}

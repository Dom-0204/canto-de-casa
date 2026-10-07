// Browser-local helpers: the customer's past order ids live in localStorage so
// "Meus Pedidos" works across reloads without an account system.

const ORDERS_KEY = "canto-de-casa-orders-v1";

export function getMyOrderIds(): string[] {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function rememberOrderId(id: string): void {
  const ids = [id, ...getMyOrderIds().filter((x) => x !== id)].slice(0, 20);
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(ids));
  } catch {
    // storage blocked — tracking link on the confirmation screen still works
  }
}

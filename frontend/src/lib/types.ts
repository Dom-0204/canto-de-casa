// Hand-written mirrors of the backend Pydantic models (backend/models/*.py).
// Nothing infers across the HTTP boundary — keep these in sync in the same edit.

export interface Category {
  id: string;
  name: string;
  addon_price: number;
  sort_order: number;
}

export interface ProductSize {
  id: string;
  name: string;
  price: number;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  description: string;
  image: string | null;
  sizes: ProductSize[];
  available: boolean;
  sort_order: number;
}

export interface Addon {
  id: string;
  category_id: string;
  name: string;
  available: boolean;
}

export interface MenuResponse {
  categories: Category[];
  products: Product[];
  addons: Addon[];
  store_open: boolean;
  whatsapp: string;
}

export type OrderStatus = "pendente" | "em_preparo" | "saiu_para_entrega" | "entregue" | "cancelado";
export type PaymentMethod = "pix" | "dinheiro" | "cartao_credito" | "cartao_debito";
export type Fulfillment = "entrega" | "retirada";

export interface Address {
  street: string;
  number: string;
  district: string;
  complement: string;
  reference: string;
}

export interface OrderAddon {
  id: string;
  name: string;
  price: number;
}

export interface OrderItem {
  product_id: string;
  product_name: string;
  size_id: string | null;
  size_name: string;
  addons: OrderAddon[];
  unit_price: number;
  quantity: number;
  notes: string;
}

export interface Order {
  id: string;
  code: string;
  status: OrderStatus;
  customer_name: string;
  customer_phone: string;
  fulfillment: Fulfillment;
  address: Address | null;
  payment_method: PaymentMethod;
  change_for: number | null;
  notes: string;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  pix_payload: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItemIn {
  product_id: string;
  size_id: string | null;
  addon_ids: string[];
  quantity: number;
  notes: string;
}

export interface OrderCreatePayload {
  customer_name: string;
  customer_phone: string;
  fulfillment: Fulfillment;
  address: Address | null;
  payment_method: PaymentMethod;
  change_for: number | null;
  notes: string;
  items: OrderItemIn[];
}

export interface StoreSettings {
  id: string;
  open: boolean;
  whatsapp: string;
  updated_at: string | null;
}

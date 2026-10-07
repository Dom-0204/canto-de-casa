import { Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { CartProvider } from "@/lib/cart";
import Menu from "@/pages/Menu";
import CartPage from "@/pages/Cart";
import Checkout from "@/pages/Checkout";
import OrderTracking from "@/pages/OrderTracking";
import Orders from "@/pages/Orders";
import Admin from "@/pages/Admin";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <CartProvider>
      <Routes>
        <Route path="/" element={<Menu />} />
        <Route path="/carrinho" element={<CartPage />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/pedido/:id" element={<OrderTracking />} />
        <Route path="/pedidos" element={<Orders />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Menu />} />
      </Routes>
      <Toaster />
    </CartProvider>
  );
}

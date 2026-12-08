import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Flame, LogOut, RefreshCcw, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { AdminMenuManager } from "@/components/admin/AdminMenuManager";
import { AdminOrderCard } from "@/components/admin/AdminOrderCard";
import { CustomersTab } from "@/components/admin/CustomersTab";
import { FiscalTab } from "@/components/admin/FiscalTab";
import { DashboardTab } from "@/components/admin/DashboardTab";
import { KitchenBoard } from "@/components/admin/KitchenBoard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiGet, apiPatch, apiPost, apiPut } from "@/lib/api";
import { errorDetail } from "@/lib/errors";
import { beep } from "@/lib/sound";
import { beginSession, endSession } from "@/lib/session";
import type { AuthSession, MenuResponse, Order, OrderStatus, StaffPermission, StaffRole, StoreSettings } from "@/lib/types";

const ROLE_LABELS: Record<StaffRole, string> = {
  dono: "Dono",
  gerente: "Gerente",
  funcionario: "Funcionário",
};

const ROLE_DESCRIPTIONS: Record<StaffRole, string> = {
  dono: "Acesso completo, incluindo visão geral e fiscal.",
  gerente: "Cozinha, pedidos, cardápio, loja e clientes.",
  funcionario: "Acompanhe a cozinha e atualize pedidos.",
};

function AdminLogin() {
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("dono");
  const login = useMutation({
    mutationFn: () => apiPost<AuthSession>("/auth/login", { password, role }),
    onSuccess: () => {
      beginSession();
      // beginSession limpa o cache do react-query; o estado local "loggedIn"
      // assume a partir daqui (o cookie httpOnly decide no hard reload).
      window.location.reload();
    },
    onError: (err) => toast.error(errorDetail(err, "Senha incorreta")),
  });

  return (
    <main id="main-content" className="flex min-h-svh items-center justify-center bg-[#FFFDF9] p-4 text-[#2A1810]">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#D9381E] to-[#A82810] text-white shadow-md shadow-[#D9381E]/25">
            <Flame className="h-7 w-7" />
          </span>
          <CardTitle className="mt-2 font-heading text-xl font-extrabold" data-testid="admin-login-title">
            Painel da Loja
          </CardTitle>
          <p className="text-sm text-[#7C5D4F]">Canto de Casa - área da cozinha</p>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (password.length > 0) login.mutate();
            }}
            className="space-y-3"
          >
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-bold">Escolha seu perfil</legend>
              {(Object.keys(ROLE_LABELS) as StaffRole[]).map((option) => (
                <label
                  key={option}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-[#D9381E] ${
                    role === option
                      ? "border-[#D9381E] bg-[#FFF4EE]"
                      : "border-[#E8DDD5] bg-white hover:bg-[#FFF9F5]"
                  }`}
                  data-testid={`admin-login-role-${option}`}
                >
                  <input
                    type="radio"
                    name="staff-role"
                    value={option}
                    checked={role === option}
                    onChange={() => setRole(option)}
                    className="mt-1 accent-[#D9381E]"
                  />
                  <span>
                    <span className="block text-sm font-bold">{ROLE_LABELS[option]}</span>
                    <span className="block text-xs leading-relaxed text-[#7C5D4F]">
                      {ROLE_DESCRIPTIONS[option]}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
            <Label htmlFor="admin-login-password">Senha</Label>
            <Input
              id="admin-login-password"
              type="password"
              data-testid="admin-login-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha do painel"
              className="h-12 border-[#E8DDD5]"
              autoComplete="current-password"
            />
            <Button
              type="submit"
              data-testid="admin-login-submit"
              disabled={login.isPending || password.length === 0}
              className="h-12 w-full rounded-full bg-[#D9381E] font-bold text-white"
            >
              {login.isPending ? "Entrando..." : "Entrar"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}

function AdminDashboard({
  role,
  permissions,
}: {
  role: StaffRole;
  permissions: StaffPermission[];
}) {
  const qc = useQueryClient();
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem("canto-admin-sound") !== "off");
  const seenRef = useRef<Set<string> | null>(null);

  const orders = useQuery({
    queryKey: ["admin-orders"],
    queryFn: () => apiGet<Order[]>("/admin/orders"),
    refetchInterval: 8000,
  });
  const menu = useQuery({
    queryKey: ["admin-menu"],
    queryFn: () => apiGet<MenuResponse>("/admin/menu"),
    enabled: permissions.includes("cardapio"),
  });
  const settings = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => apiGet<StoreSettings>("/admin/settings"),
  });
  const storeOpen = settings.data?.open ?? true;
  const can = (permission: StaffPermission) => permissions.includes(permission);
  const defaultTab = can("dashboard") ? "visao-geral" : "cozinha";

  useEffect(() => {
    const list = orders.data;
    if (!list) return;
    if (seenRef.current === null) {
      seenRef.current = new Set(list.map((o) => o.id));
      return;
    }
    const fresh = list.filter((o) => !seenRef.current!.has(o.id));
    if (fresh.length > 0) {
      seenRef.current = new Set(list.map((o) => o.id));
      if (soundOn) beep(3);
      toast(`Novo pedido #${fresh.map((o) => o.code).join(", #")}`, {
        description: "Abra a aba Cozinha para aceitar",
      });
    }
  }, [orders.data, soundOn]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    try {
      localStorage.setItem("canto-admin-sound", next ? "on" : "off");
    } catch {
      // ignore
    }
    if (next) beep(1);
  };

  const statusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatus }) =>
      apiPatch<Order>(`/admin/orders/${orderId}/status`, { status }),
    onSuccess: (order) => {
      void qc.invalidateQueries({ queryKey: ["admin-orders"] });
      void qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      void qc.invalidateQueries({ queryKey: ["order", order.id] });
      void qc.invalidateQueries({ queryKey: ["my-orders"] });
      toast.success(`Pedido #${order.code} atualizado`);
    },
    onError: (err) => toast.error(errorDetail(err)),
  });

  const settingsMutation = useMutation({
    mutationFn: (body: { open?: boolean; whatsapp?: string }) => apiPut<StoreSettings>("/admin/settings", body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-settings"] });
      void qc.invalidateQueries({ queryKey: ["menu"] });
      toast.success("Configurações salvas");
    },
    onError: (err) => toast.error(errorDetail(err)),
  });

  const openOrders = (orders.data ?? []).filter((o) => !["entregue", "cancelado"].includes(o.status));
  const onStatus = (orderId: string, status: OrderStatus) => statusMutation.mutate({ orderId, status });

  return (
    <main id="main-content" className="min-h-svh bg-[#FFFDF9] text-[#2A1810]">
      <header className="bg-[#1E140F] px-4 py-3 text-[#FAF5F0]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#D9381E] to-[#A82810]">
              <Flame className="h-5 w-5" />
            </span>
            <div>
              <p className="font-heading text-sm font-extrabold leading-tight">Canto de Casa - Painel</p>
              <p className="text-[11px] text-[#A8968C]" data-testid="admin-open-orders-count">
                {openOrders.length} pedido{openOrders.length === 1 ? "" : "s"} em aberto
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Badge className="h-7 rounded-full bg-white/10 px-3 text-[#FAF5F0]" data-testid="admin-active-role">
              {ROLE_LABELS[role]}
            </Badge>
            <button
              type="button"
              data-testid="admin-sound-toggle"
              onClick={toggleSound}
              className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/10"
              aria-label={soundOn ? "Desativar alerta sonoro" : "Ativar alerta sonoro"}
            >
              {soundOn ? <Volume2 className="h-5 w-5 text-[#FBBF24]" /> : <VolumeX className="h-5 w-5" />}
            </button>
            <button
              type="button"
              data-testid="admin-logout-button"
              onClick={() => void endSession("/admin")}
              className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/10"
              aria-label="Sair do painel"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-4">
        <Card data-testid="admin-store-status-card">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div role="status" aria-live="polite">
              <p className="font-heading text-base font-extrabold">
                Loja está {storeOpen ? "ABERTA" : "FECHADA"}
              </p>
              <p className="text-xs text-[#7C5D4F]">
                {storeOpen
                  ? "Recebendo pedidos normalmente pelo site."
                  : "Novos pedidos estão bloqueados no site até reabrir."}
              </p>
            </div>
            {role !== "funcionario" && (
              <Button
                type="button"
                data-testid="admin-store-toggle"
                disabled={settingsMutation.isPending}
                onClick={() => settingsMutation.mutate({ open: !storeOpen })}
                className={
                  storeOpen
                    ? "h-11 rounded-full bg-red-600 px-5 font-bold text-white hover:bg-red-700"
                    : "h-11 rounded-full bg-green-600 px-5 font-bold text-white hover:bg-green-700"
                }
              >
                {storeOpen ? "Fechar a loja" : "Abrir a loja"}
              </Button>
            )}
          </CardContent>
        </Card>

        <Tabs defaultValue={defaultTab} className="mt-4">
          <TabsList className="h-auto flex-wrap" data-testid="admin-tabs">
            {can("dashboard") && <TabsTrigger value="visao-geral" data-testid="admin-tab-dashboard">Visão geral</TabsTrigger>}
            {can("cozinha") && <TabsTrigger value="cozinha" data-testid="admin-tab-cozinha">Cozinha</TabsTrigger>}
            {can("pedidos") && <TabsTrigger value="pedidos" data-testid="admin-tab-pedidos">Pedidos</TabsTrigger>}
            {can("cardapio") && <TabsTrigger value="cardapio" data-testid="admin-tab-cardapio">Cardápio</TabsTrigger>}
            {can("loja") && <TabsTrigger value="loja" data-testid="admin-tab-loja">Loja</TabsTrigger>}
            {can("clientes") && <TabsTrigger value="clientes" data-testid="admin-tab-clientes">Clientes</TabsTrigger>}
            {can("fiscal") && <TabsTrigger value="fiscal" data-testid="admin-tab-fiscal">Fiscal (NFC-e)</TabsTrigger>}
          </TabsList>

          {can("dashboard") && (
            <TabsContent value="visao-geral" className="mt-4">
              <DashboardTab />
            </TabsContent>
          )}

          {can("cozinha") && (
            <TabsContent value="cozinha" className="mt-4">
              <KitchenBoard
                orders={orders.data}
                isLoading={orders.isPending}
                isError={orders.isError}
                onRetry={() => void orders.refetch()}
                busy={statusMutation.isPending}
                onStatus={onStatus}
              />
            </TabsContent>
          )}

          {can("pedidos") && <TabsContent value="pedidos" className="mt-4">
            {orders.isPending ? (
              <div className="grid gap-3 md:grid-cols-2" data-testid="admin-orders-loading">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-48 animate-pulse rounded-2xl bg-muted" />
                ))}
              </div>
            ) : orders.isError ? (
              <div className="rounded-2xl border border-[#E8DDD5] bg-card p-5 text-center" data-testid="admin-orders-error">
                <p className="text-sm font-semibold">Não conseguimos carregar os pedidos.</p>
                <Button
                  type="button"
                  data-testid="admin-orders-retry"
                  onClick={() => void orders.refetch()}
                  className="mt-3 h-11 rounded-full bg-[#D9381E] px-5 font-bold text-white"
                >
                  <RefreshCcw className="h-4 w-4" /> Recarregar
                </Button>
              </div>
            ) : (orders.data ?? []).length === 0 ? (
              <p
                className="rounded-2xl border border-dashed border-[#E8DDD5] p-6 text-center text-sm text-[#7C5D4F]"
                data-testid="admin-orders-empty"
              >
                Nenhum pedido ainda — quando chegar, ele aparece aqui e na Cozinha.
              </p>
            ) : (
              <div className="grid items-start gap-3 md:grid-cols-2" data-testid="admin-orders-list">
                {(orders.data ?? []).map((order) => (
                  <AdminOrderCard key={order.id} order={order} busy={statusMutation.isPending} onStatus={onStatus} />
                ))}
              </div>
            )}
          </TabsContent>}

          {can("cardapio") && (
            <TabsContent value="cardapio" className="mt-4">
              <AdminMenuManager menu={menu.data} />
            </TabsContent>
          )}

          {can("loja") && (
            <TabsContent value="loja" className="mt-4">
              <StoreTab
                settings={settings.data}
                onSave={(body) => settingsMutation.mutate(body)}
                saving={settingsMutation.isPending}
              />
            </TabsContent>
          )}

          {can("clientes") && (
            <TabsContent value="clientes" className="mt-4">
              <CustomersTab />
            </TabsContent>
          )}

          {can("fiscal") && (
            <TabsContent value="fiscal" className="mt-4">
              <FiscalTab />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </main>
  );
}

function StoreTab({
  settings,
  onSave,
  saving,
}: {
  settings?: StoreSettings;
  onSave: (body: { open?: boolean; whatsapp?: string }) => void;
  saving: boolean;
}) {
  const [whatsapp, setWhatsapp] = useState(settings?.whatsapp ?? "");
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    setWhatsapp(settings?.whatsapp ?? "");
    setDirty(false);
  }, [settings?.whatsapp]);
  const storeOpen = settings?.open ?? true;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base font-extrabold">Status da loja</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-[#7C5D4F]">
            Feche a loja quando a cozinha lotar ou no fim do expediente — o site para de aceitar pedidos
            na hora.
          </p>
          <Button
            type="button"
            data-testid="admin-store-toggle-loja"
            disabled={saving}
            onClick={() => onSave({ open: !storeOpen })}
            className={
              storeOpen
                ? "h-12 w-full rounded-full bg-red-600 font-bold text-white hover:bg-red-700"
                : "h-12 w-full rounded-full bg-green-600 font-bold text-white hover:bg-green-700"
            }
          >
            {storeOpen ? "Fechar a loja agora" : "Abrir a loja agora"}
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base font-extrabold">WhatsApp da loja</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Label htmlFor="admin-whatsapp">Número com DDI e DDD</Label>
          <Input
            id="admin-whatsapp"
            data-testid="admin-whatsapp-input"
            value={whatsapp}
            onChange={(e) => {
              setWhatsapp(e.target.value);
              setDirty(true);
            }}
            placeholder="5588999999999"
            inputMode="numeric"
            className="h-12 border-[#E8DDD5]"
          />
          <Button
            type="button"
            data-testid="admin-whatsapp-save"
            disabled={saving || !dirty || whatsapp.trim().length < 10}
            onClick={() => onSave({ whatsapp: whatsapp.trim() })}
            className="h-11 w-full rounded-full bg-[#D9381E] font-bold text-white"
          >
            Salvar número
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Admin() {
  const me = useQuery({
    queryKey: ["auth"],
    queryFn: () => apiGet<AuthSession>("/auth/me"),
    retry: false,
  });

  if (me.isPending) {
    return (
      <main id="main-content" className="flex min-h-svh items-center justify-center bg-[#FFFDF9]" data-testid="admin-loading">
        <Flame className="h-8 w-8 animate-pulse text-[#D9381E]" />
      </main>
    );
  }
  if (me.isError || !me.data?.authenticated || !me.data.role) {
    return (
      <>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-50 focus-visible:rounded-full focus-visible:bg-white focus-visible:px-4 focus-visible:py-2 focus-visible:font-bold"
        >
          Pular para o conteúdo principal
        </a>
        <AdminLogin />
      </>
    );
  }
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-50 focus-visible:rounded-full focus-visible:bg-white focus-visible:px-4 focus-visible:py-2 focus-visible:font-bold"
      >
        Pular para o conteúdo principal
      </a>
      <AdminDashboard role={me.data.role} permissions={me.data.permissions} />
    </>
  );
}

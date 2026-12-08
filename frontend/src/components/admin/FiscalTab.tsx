import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CloudOff, CloudUpload, FileCode2, FileJson, RefreshCcw, ShieldCheck, Split } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { errorDetail } from "@/lib/errors";
import { brl, shortDate } from "@/lib/format";
import type { FiscalDocument, FiscalOverview } from "@/lib/types";

export function FiscalTab() {
  const qc = useQueryClient();
  const [selectedDoc, setSelectedDoc] = useState<{ doc: FiscalDocument; mode: "json" | "xml" } | null>(null);
  const [showComboJson, setShowComboJson] = useState(false);

  const overview = useQuery({
    queryKey: ["admin-fiscal"],
    queryFn: () => apiGet<FiscalOverview>("/admin/fiscal/overview"),
    refetchInterval: 15_000,
  });

  const comboJson = useQuery({
    queryKey: ["admin-fiscal-combo"],
    queryFn: () => apiGet<Record<string, unknown>>("/admin/fiscal/combo-example"),
    enabled: showComboJson,
  });

  const toggleContingency = useMutation({
    mutationFn: (offline_contingency: boolean) =>
      apiPost<{ offline_contingency: boolean }>("/admin/fiscal/contingency", { offline_contingency }),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ["admin-fiscal"] });
      toast.success(
        res.offline_contingency
          ? "Modo Contingência Offline ATIVADO — pedidos continuam sendo emitidos (tpEmis=9)"
          : "Conexão com SEFAZ restaurada (tpEmis=1)"
      );
    },
    onError: (err) => toast.error(errorDetail(err, "Erro ao alterar contingência")),
  });

  const syncMutation = useMutation({
    mutationFn: () => apiPost<{ synced_count: number }>("/admin/fiscal/sync", {}),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ["admin-fiscal"] });
      void qc.invalidateQueries({ queryKey: ["admin-orders"] });
      toast.success(`${res.synced_count} NFC-e(s) sincronizada(s) com a SEFAZ!`);
    },
    onError: (err) => toast.error(errorDetail(err, "Erro ao sincronizar notas")),
  });

  const [cnpj, setCnpj] = useState("");
  const [razao, setRazao] = useState("");
  const [ie, setIe] = useState("");
  const [cscId, setCscId] = useState("");

  useEffect(() => {
    if (overview.data?.certificate) {
      setCnpj(overview.data.certificate.cnpj);
      setRazao(overview.data.certificate.razao_social);
      setIe(overview.data.certificate.inscricao_estadual);
      setCscId(overview.data.certificate.csc_id);
    }
  }, [overview.data?.certificate]);

  const certMutation = useMutation({
    mutationFn: () =>
      apiPut("/admin/fiscal/certificate", {
        cnpj,
        razao_social: razao,
        inscricao_estadual: ie,
        uf: "CE",
        ambiente: overview.data?.certificate.ambiente ?? "homologacao",
        csc_id: cscId,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-fiscal"] });
      toast.success("Certificado A1 atualizado!");
    },
    onError: (err) => toast.error(errorDetail(err, "Erro ao salvar certificado")),
  });

  if (overview.isPending) {
    return <div className="h-48 animate-pulse rounded-2xl bg-muted" />;
  }

  if (overview.isError || !overview.data) {
    return (
      <Card>
        <CardContent className="py-6 text-center">
          <p className="text-sm font-semibold">Não foi possível carregar o módulo fiscal.</p>
          <Button onClick={() => void overview.refetch()} className="mt-3 rounded-full bg-[#D9381E] text-white">
            <RefreshCcw className="h-4 w-4" /> Tentar novamente
          </Button>
        </CardContent>
      </Card>
    );
  }

  const data = overview.data;

  return (
    <div className="space-y-4">
      {/* Simulador de Contingência Offline + Segregação */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className={data.offline_contingency ? "border-amber-400 bg-amber-50/50" : "border-green-200"}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 font-heading text-base font-extrabold">
              <CloudOff className="h-4 w-4 text-[#D9381E]" />
              Contingência Offline (NFC-e 65)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-[#7C5D4F]">
              {data.offline_contingency
                ? "SIMULAÇÃO ATIVA: Internet/SEFAZ fora do ar. Pedidos geram NFC-e em contingência (tpEmis=9) sem travar a venda."
                : "Conexão normal com a SEFAZ-CE (tpEmis=1). Simule uma queda de internet sexta à noite para testar."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={toggleContingency.isPending}
                onClick={() => toggleContingency.mutate(!data.offline_contingency)}
                className={
                  data.offline_contingency
                    ? "h-10 rounded-full bg-green-600 px-4 text-xs font-bold text-white hover:bg-green-700"
                    : "h-10 rounded-full bg-amber-600 px-4 text-xs font-bold text-white hover:bg-amber-700"
                }
              >
                {data.offline_contingency ? "Restaurar SEFAZ Online" : "Simular Queda de Internet"}
              </Button>
              {data.pending_sync_count > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={syncMutation.isPending}
                  onClick={() => syncMutation.mutate()}
                  className="h-10 rounded-full border-amber-500 px-4 text-xs font-bold text-amber-900"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  Sincronizar ({data.pending_sync_count})
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 font-heading text-base font-extrabold">
              <Split className="h-4 w-4 text-[#D9381E]" />
              Produção Própria (CFOP 5101)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-2xl font-extrabold text-[#2A1810]">{brl(data.total_cfop_5101)}</p>
            <p className="mt-1 text-xs text-[#7C5D4F]">
              Pastéis, pizzas, esfihas, calzones, sucos e porções · CSOSN 102
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 font-heading text-base font-extrabold">
              <Split className="h-4 w-4 text-blue-700" />
              Revenda c/ ST (CFOP 5405)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-2xl font-extrabold text-blue-900">{brl(data.total_cfop_5405)}</p>
            <p className="mt-1 text-xs text-[#7C5D4F]">
              Refrigerantes, águas e bebidas industrializadas · CSOSN 500
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Certificado A1 + Exemplo JSON Combo */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 font-heading text-base font-extrabold">
              <ShieldCheck className="h-4 w-4 text-green-700" />
              Certificado Digital A1 (Emitente)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">CNPJ</Label>
                <Input value={cnpj} onChange={(e) => setCnpj(e.target.value)} className="h-9 text-xs" />
              </div>
              <div>
                <Label className="text-xs">Inscrição Estadual</Label>
                <Input value={ie} onChange={(e) => setIe(e.target.value)} className="h-9 text-xs" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <Label className="text-xs">Razão Social</Label>
                <Input value={razao} onChange={(e) => setRazao(e.target.value)} className="h-9 text-xs" />
              </div>
              <div>
                <Label className="text-xs">CSC ID</Label>
                <Input value={cscId} onChange={(e) => setCscId(e.target.value)} className="h-9 text-xs" />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-[#7C5D4F]">
              <span>
                Série: {data.certificate.serial_number} · Validade: {data.certificate.valid_until}
              </span>
              <Button
                type="button"
                size="sm"
                disabled={certMutation.isPending}
                onClick={() => certMutation.mutate()}
                className="h-8 rounded-full bg-[#D9381E] px-4 text-xs font-bold text-white"
              >
                Salvar A1
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 font-heading text-base font-extrabold">
              <FileJson className="h-4 w-4 text-[#D9381E]" />
              JSON de Combo (1 Lanche + 1 Bebida)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-[#7C5D4F]">
              Simulação pronta para Focus NFe / Nuvem Fiscal com <strong>Pastel Moda da Casa (CFOP 5101)</strong> +{" "}
              <strong>Refrigerante Lata (CFOP 5405)</strong> e alíquotas CBS/IBS.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowComboJson((v) => !v)}
              className="h-9 rounded-full border-[#E8DDD5] text-xs font-bold"
            >
              {showComboJson ? "Ocultar JSON do Combo" : "Visualizar JSON do Combo"}
            </Button>
            {showComboJson && comboJson.data && (
              <pre className="max-h-56 overflow-auto rounded-xl bg-[#2A1810] p-3 text-[11px] text-[#FFFDF9]">
                {JSON.stringify(comboJson.data, null, 2)}
              </pre>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Lista de NFC-e emitidas + Guarda de XML 5 anos */}
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base font-extrabold">
            Notas Fiscais Emitidas — NFC-e Modelo 65 (Guarda XML: 5 anos)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.documents.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E8DDD5] p-6 text-center text-sm text-[#7C5D4F]">
              Nenhuma NFC-e emitida ainda. Faça um pedido no cardápio para gerar a primeira nota com segregação CFOP.
            </p>
          ) : (
            <div className="space-y-3">
              {data.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E8DDD5] bg-[#FFFDF9] p-3 md:flex-row md:items-center"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-sm font-extrabold">
                        NFC-e #{doc.numero} · Pedido #{doc.order_code}
                      </span>
                      <Badge
                        variant="outline"
                        className={
                          doc.status === "autorizada"
                            ? "border-green-300 bg-green-100 text-green-900"
                            : "border-amber-300 bg-amber-100 text-amber-900"
                        }
                      >
                        {doc.status === "autorizada" ? "Autorizada SEFAZ" : "Contingência Offline (tpEmis 9)"}
                      </Badge>
                    </div>
                    <p className="font-mono text-[11px] text-[#7C5D4F]">Chave: {doc.chave_acesso}</p>
                    <p className="text-[#7C5D4F]">
                      5101 (Própria): <strong>{brl(doc.total_producao_propria)}</strong> · 5405 (ST):{" "}
                      <strong>{brl(doc.total_revenda_st)}</strong> · Total: <strong>{brl(doc.total_nota)}</strong> ·
                      XML retido até {shortDate(doc.xml_retention_until)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedDoc({ doc, mode: "json" })}
                      className="h-8 rounded-full text-xs"
                    >
                      <FileJson className="h-3.5 w-3.5" /> JSON API
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedDoc({ doc, mode: "xml" })}
                      className="h-8 rounded-full text-xs"
                    >
                      <FileCode2 className="h-3.5 w-3.5" /> XML
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedDoc && (
            <div className="mt-4 rounded-xl border border-[#E8DDD5] bg-[#2A1810] p-4 text-[#FFFDF9]">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold">
                  {selectedDoc.mode === "json" ? "JSON de Requisição (API Fiscal)" : "XML NFC-e 4.00 (Guarda 5 anos)"} —
                  Pedido #{selectedDoc.doc.order_code}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedDoc(null)}
                  className="h-7 text-xs text-[#FFFDF9] hover:bg-white/10"
                >
                  Fechar
                </Button>
              </div>
              <pre className="max-h-72 overflow-auto text-[11px] leading-relaxed">
                {selectedDoc.mode === "json"
                  ? JSON.stringify(selectedDoc.doc.api_request_json, null, 2)
                  : selectedDoc.doc.xml_content}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

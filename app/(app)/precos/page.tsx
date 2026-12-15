"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  calcularResumo,
  gerarMemoriaCalculoMarkdown,
  moeda,
  ROTULOS_DESCARTE,
  type Cotacao,
  type MotivoDescarte,
} from "@/lib/precos";
import { useWorkspace } from "../workspace-provider";

const PRESETS = [
  { codigo: "461819", nome: "Papel sulfite A4 75g", qtd: 22080, uf: "" },
  { codigo: "461819", nome: "Papel (PDM 19746 · PA)", qtd: 22080, uf: "PA" },
  { codigo: "461548", nome: "Óleo Diesel S10 (PA)", qtd: 30000, uf: "PA" },
  { codigo: "461548", nome: "Óleo Diesel S10 (BR)", qtd: 30000, uf: "" },
];

export default function PaginaPrecos() {
  const router = useRouter();
  const { ws, podeEditar, salvarPesquisaNoProcesso, enviarParaGerador } = useWorkspace();

  const [codigo, setCodigo] = useState("461819");
  const [uf, setUf] = useState("PA");
  const [quantidade, setQuantidade] = useState(22080);
  const [metodo, setMetodo] = useState<"mediana" | "media">("mediana");
  const [processoId, setProcessoId] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [origem, setOrigem] = useState<string>("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [itemDescricao, setItemDescricao] = useState<string>("PAPEL PARA IMPRESSÃO FORMATADO A4 75 G/M2");
  const [cotacoes, setCotacoes] = useState<Cotacao[]>([]);

  // Cotação manual (ex.: fornecedor ou PNCP direto)
  const [novaFonte, setNovaFonte] = useState<"PNCP" | "Fornecedor" | "Manual">("Fornecedor");
  const [novoOrgao, setNovoOrgao] = useState("");
  const [novoPreco, setNovoPreco] = useState("");
  const [novaUf, setNovaUf] = useState("PA");

  useEffect(() => {
    if (ws && !processoId) setProcessoId(ws.processoAtivoId);
  }, [ws, processoId]);

  async function consultar(cod = codigo, ufFiltro = uf, modo = "auto") {
    setCarregando(true);
    setErro(null);
    setAviso(null);
    try {
      const qs = new URLSearchParams({ codigo: cod, uf: ufFiltro, modo });
      const res = await fetch(`/api/precos?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.erro ?? "Erro ao consultar preços.");
      setCotacoes(json.cotacoes ?? []);
      setOrigem(json.origem ?? "Compras.gov.br");
      setAviso(json.aviso ?? null);
      if (json.item?.descricaoItem) setItemDescricao(json.item.descricaoItem);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    consultar("461819", "PA", "snapshot");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resumo = useMemo(() => calcularResumo(cotacoes, quantidade, metodo), [cotacoes, quantidade, metodo]);

  function alternarSituacao(id: string, motivo: MotivoDescarte = "manual") {
    if (!podeEditar) return;
    setCotacoes((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        if (c.situacao === "valida") {
          return { ...c, situacao: "descartada", motivoDescarte: motivo, observacao: ROTULOS_DESCARTE[motivo] };
        }
        return { ...c, situacao: "valida", motivoDescarte: undefined, observacao: "Reintegrada manualmente pelo agente." };
      }),
    );
  }

  function adicionarManual(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEditar) return;
    const p = Number(novoPreco.replace(",", "."));
    if (!novoOrgao.trim() || !Number.isFinite(p) || p <= 0) return;
    const nova: Cotacao = {
      id: `manual-${Date.now()}`,
      fonte: novaFonte,
      codigoItem: Number(codigo) || null,
      descricao: itemDescricao,
      descricaoDetalhada: "Cotação inserida manualmente no processo.",
      orgao: novoOrgao.trim(),
      uf: novaUf || "PA",
      municipio: "",
      fornecedor: novoOrgao.trim(),
      marca: "—",
      data: new Date().toISOString().slice(0, 10),
      unidade: cotacoes[0]?.unidade ?? "UN",
      quantidadeCompra: quantidade,
      precoUnitario: p,
      situacao: "valida",
    };
    setCotacoes((prev) => [nova, ...prev]);
    setNovoOrgao("");
    setNovoPreco("");
  }

  function baixarMemoria() {
    const md = gerarMemoriaCalculoMarkdown({
      objeto: itemDescricao,
      codigoCatmat: codigo,
      unidade: cotacoes.find((c) => c.situacao === "valida")?.unidade ?? "UN",
      resumo,
      cotacoes,
      metodo,
    });
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `memoria-calculo-catmat-${codigo}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function salvarEEnviar(irParaGerador: boolean) {
    const alvo = processoId || ws?.processoAtivoId;
    const md = gerarMemoriaCalculoMarkdown({
      objeto: itemDescricao,
      codigoCatmat: codigo,
      unidade: cotacoes.find((c) => c.situacao === "valida")?.unidade ?? "UN",
      resumo,
      cotacoes,
      metodo,
    });
    if (alvo) {
      await salvarPesquisaNoProcesso(alvo, {
        codigoCatmat: codigo,
        objeto: itemDescricao,
        uf: uf || "BR",
        unidade: cotacoes.find((c) => c.situacao === "valida")?.unidade ?? "UN",
        metodo,
        resumo,
        salvaEm: new Date().toISOString(),
        memoriaMarkdown: md,
      });
    }
    if (irParaGerador) {
      const proc = ws?.processos.find((p) => p.id === alvo);
      enviarParaGerador(
        {
          orgao: proc?.orgao ?? "Imprensa Oficial do Estado do Pará (IOEPA)",
          objeto: itemDescricao,
          quantidade: `${quantidade.toLocaleString("pt-BR")} unidades`,
          valor: `${moeda(resumo.valorReferencia)} por unidade (${metodo === "mediana" ? "mediana" : "média saneada"} de ${resumo.validas} cotações válidas no Compras.gov.br, total estimado ${moeda(resumo.valorEstimadoTotal)})`,
        },
        "etp",
        alvo,
      );
      router.push("/gerar?tipo=etp");
    }
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-bold">Pesquisa de preços (art. 23)</h1>
          <div className="text-[13px] text-mudo">
            Consulta oficial ao Compras.gov.br (CATMAT) com saneamento estatístico e memória de cálculo
          </div>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button type="button" onClick={baixarMemoria} className="rounded-lg border border-linha bg-white px-3.5 py-2 text-sm font-medium hover:border-rio">
            Exportar memória (.md)
          </button>
          <button type="button" onClick={() => window.print()} className="rounded-lg border border-linha bg-white px-3.5 py-2 text-sm font-medium hover:border-rio">
            Imprimir / PDF
          </button>
          <button
            type="button"
            disabled={!podeEditar || resumo.validas === 0}
            onClick={() => salvarEEnviar(true)}
            className="rounded-lg bg-rio px-3.5 py-2 text-sm font-semibold text-white hover:bg-rio-escuro disabled:opacity-40"
          >
            Levar estimativa ao ETP →
          </button>
        </div>
      </header>

      {/* Filtros de busca */}
      <div className="no-print rounded-xl border border-linha bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-tinta-2">Consultas rápidas:</span>
          {PRESETS.map((p) => (
            <button
              key={`${p.codigo}-${p.uf}`}
              type="button"
              onClick={() => {
                setCodigo(p.codigo);
                setUf(p.uf);
                setQuantidade(p.qtd);
                consultar(p.codigo, p.uf, "auto");
              }}
              className="rounded-full border border-linha bg-fundo px-3 py-1 hover:border-rio hover:text-rio-escuro"
            >
              {p.nome}
            </button>
          ))}
        </div>

        <div className="grid gap-3 md:grid-cols-[150px_110px_140px_170px_1fr_auto] items-end">
          <label className="block text-xs font-medium text-tinta-2">
            Código CATMAT
            <input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
              className="mt-1 w-full rounded-md border border-linha px-2.5 py-1.5 text-sm"
              placeholder="Ex.: 461819"
            />
          </label>
          <label className="block text-xs font-medium text-tinta-2">
            UF (opcional)
            <select
              value={uf}
              onChange={(e) => setUf(e.target.value)}
              className="mt-1 w-full rounded-md border border-linha px-2 py-1.5 text-sm"
            >
              <option value="">Brasil</option>
              <option value="PA">PA</option>
              <option value="AM">AM</option>
              <option value="AP">AP</option>
              <option value="TO">TO</option>
              <option value="RO">RO</option>
              <option value="RR">RR</option>
              <option value="AC">AC</option>
              <option value="MA">MA</option>
            </select>
          </label>
          <label className="block text-xs font-medium text-tinta-2">
            Qtd. planejada
            <input
              type="number"
              min={1}
              value={quantidade}
              onChange={(e) => setQuantidade(Math.max(1, Number(e.target.value) || 1))}
              className="mt-1 w-full rounded-md border border-linha px-2.5 py-1.5 text-sm"
            />
          </label>
          <label className="block text-xs font-medium text-tinta-2">
            Critério (IN 65/2021)
            <select
              value={metodo}
              onChange={(e) => setMetodo(e.target.value as "mediana" | "media")}
              className="mt-1 w-full rounded-md border border-linha px-2 py-1.5 text-sm"
            >
              <option value="mediana">Mediana</option>
              <option value="media">Média saneada</option>
            </select>
          </label>
          <label className="block text-xs font-medium text-tinta-2">
            Vincular ao processo
            <select
              value={processoId}
              onChange={(e) => setProcessoId(e.target.value)}
              className="mt-1 w-full rounded-md border border-linha px-2 py-1.5 text-sm"
            >
              {(ws?.processos ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.numero} — {p.objeto.slice(0, 42)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={carregando}
            onClick={() => consultar(codigo, uf, "ao_vivo")}
            className="rounded-lg bg-marinho px-4 py-2 text-sm font-semibold text-white hover:bg-marinho-2 disabled:opacity-40"
          >
            {carregando ? "Consultando…" : "Consultar API"}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-mudo">
          <span>
            <b>Item CATMAT {codigo}:</b> {itemDescricao}
          </span>
          {origem && <span className="rounded-full bg-rio-claro px-2.5 py-0.5 font-medium text-rio-escuro">{origem}</span>}
        </div>
        {aviso && <div className="rounded-md bg-alerta px-3 py-2 text-xs text-alerta-borda">{aviso}</div>}
        {erro && <div className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{erro}</div>}
      </div>

      {/* KPIs estatísticos */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="text-xs text-mudo">Cotações válidas</div>
          <div className="mt-1 text-2xl font-bold">{resumo.validas}</div>
          <span className="mt-1 inline-flex rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
            {resumo.descartadas} descartada(s)
          </span>
        </div>
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="text-xs text-mudo">Mediana</div>
          <div className="mt-1 text-2xl font-bold">{moeda(resumo.mediana)}</div>
          <span className="text-[11px] text-mudo">Faixa: {moeda(resumo.menorPreco)} a {moeda(resumo.maiorPreco)}</span>
        </div>
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="text-xs text-mudo">Média saneada</div>
          <div className="mt-1 text-2xl font-bold">{moeda(resumo.media)}</div>
          <span className="text-[11px] text-mudo">Desvio: {moeda(resumo.desvioPadrao)}</span>
        </div>
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="text-xs text-mudo">Coef. de variação (CV)</div>
          <div className="mt-1 text-2xl font-bold">{resumo.coeficienteVariacao.toFixed(1)}%</div>
          <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${resumo.coeficienteVariacao > 25 ? "bg-alerta text-alerta-borda" : "bg-rio-claro text-rio-escuro"}`}>
            Recomendado: {resumo.metodoRecomendado}
          </span>
        </div>
        <div className="rounded-xl border border-[#c3e6f3] bg-gradient-to-b from-[#eef9fd] to-white p-4">
          <div className="text-xs text-rio-escuro font-medium">Estimativa global</div>
          <div className="mt-1 text-xl font-bold">{moeda(resumo.valorEstimadoTotal)}</div>
          <button
            type="button"
            disabled={!podeEditar || resumo.validas === 0}
            onClick={() => salvarEEnviar(false)}
            className="no-print mt-1.5 text-xs font-semibold text-rio underline disabled:opacity-40"
          >
            Salvar no processo
          </button>
        </div>
      </div>

      {/* Inserir cotação manual */}
      <form onSubmit={adicionarManual} className="no-print rounded-xl border border-linha bg-white p-4 flex flex-wrap items-end gap-3">
        <div className="text-xs font-semibold text-tinta-2 w-full">Adicionar cotação complementar (PNCP / fornecedor direto)</div>
        <select
          value={novaFonte}
          onChange={(e) => setNovaFonte(e.target.value as "PNCP" | "Fornecedor" | "Manual")}
          className="rounded-md border border-linha px-2.5 py-1.5 text-sm"
        >
          <option value="Fornecedor">Fornecedor</option>
          <option value="PNCP">PNCP</option>
          <option value="Manual">Mídia / site</option>
        </select>
        <input
          value={novoOrgao}
          onChange={(e) => setNovoOrgao(e.target.value)}
          placeholder="Órgão ou fornecedor"
          className="flex-1 min-w-[200px] rounded-md border border-linha px-2.5 py-1.5 text-sm"
        />
        <input
          value={novaUf}
          onChange={(e) => setNovaUf(e.target.value.toUpperCase().slice(0, 2))}
          placeholder="UF"
          className="w-16 rounded-md border border-linha px-2.5 py-1.5 text-sm"
        />
        <input
          value={novoPreco}
          onChange={(e) => setNovoPreco(e.target.value)}
          placeholder="Preço unit. (ex.: 28,50)"
          className="w-44 rounded-md border border-linha px-2.5 py-1.5 text-sm"
        />
        <button
          type="submit"
          disabled={!podeEditar}
          className="rounded-md border border-linha px-3.5 py-1.5 text-sm font-semibold hover:border-rio disabled:opacity-40"
        >
          + Incluir cotação
        </button>
      </form>

      {/* Tabela de cotações */}
      <div className="rounded-xl border border-linha bg-white p-4 overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-linha text-left text-xs text-mudo">
              <th className="py-2 pr-2">Fonte / CATMAT</th>
              <th className="py-2 pr-2">Órgão / Fornecedor</th>
              <th className="py-2 pr-2">UF / Data</th>
              <th className="py-2 pr-2">Unid.</th>
              <th className="py-2 pr-2 text-right">Preço unit.</th>
              <th className="py-2 pr-2">Situação</th>
              <th className="no-print py-2 text-right">Ação</th>
            </tr>
          </thead>
          <tbody>
            {cotacoes.map((c) => (
              <tr key={c.id} className={`border-b border-linha last:border-none ${c.situacao === "descartada" ? "bg-fundo/70 text-mudo" : ""}`}>
                <td className="py-2.5 pr-2 whitespace-nowrap">
                  <div className="font-medium text-marinho">{c.fonte}</div>
                  <div className="font-mono text-[11px] text-mudo">{c.codigoItem ? `CATMAT ${c.codigoItem}` : "—"}</div>
                </td>
                <td className="py-2.5 pr-2 max-w-md">
                  <div className="font-medium text-marinho">{c.orgao}</div>
                  <div className="text-[11.5px] text-tinta-2 truncate" title={c.descricaoDetalhada || c.descricao}>
                    {c.fornecedor} {c.marca ? `· ${c.marca}` : ""}
                  </div>
                  {c.observacao && <div className="text-[11px] text-alerta-borda">{c.observacao}</div>}
                </td>
                <td className="py-2.5 pr-2 whitespace-nowrap">
                  <span>{c.uf}</span>
                  <div className="text-[11px] text-mudo">{c.data || "—"}</div>
                </td>
                <td className="py-2.5 pr-2 whitespace-nowrap">{c.unidade}</td>
                <td className="py-2.5 pr-2 text-right font-semibold whitespace-nowrap">{moeda(c.precoUnitario)}</td>
                <td className="py-2.5 pr-2 whitespace-nowrap">
                  {c.situacao === "valida" ? (
                    <span className="rounded-full bg-rio-claro px-2 py-0.5 text-[11px] font-semibold text-rio-escuro">válida</span>
                  ) : (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                      {c.motivoDescarte ?? "descartada"}
                    </span>
                  )}
                </td>
                <td className="no-print py-2.5 text-right whitespace-nowrap">
                  <button
                    type="button"
                    disabled={!podeEditar}
                    onClick={() => alternarSituacao(c.id)}
                    className="text-xs text-rio hover:underline disabled:opacity-40"
                  >
                    {c.situacao === "valida" ? "Descartar" : "Restaurar"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

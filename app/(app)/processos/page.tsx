"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ETAPAS_FLUXO } from "@/lib/armazenamento";
import { moeda } from "@/lib/precos";
import { useWorkspace } from "../workspace-provider";

export default function PaginaProcessos() {
  const router = useRouter();
  const { ws, carregado, podeEditar, definirProcessoAtivo, criarProcesso, enviarParaGerador } = useWorkspace();

  const [numero, setNumero] = useState("2027/020");
  const [orgao, setOrgao] = useState("Imprensa Oficial do Estado do Pará (IOEPA)");
  const [objeto, setObjeto] = useState("");
  const [modalidade, setModalidade] = useState("Pregão Eletrônico");
  const [requisitante, setRequisitante] = useState("");

  if (!carregado || !ws) {
    return <div className="p-6 text-sm text-mudo">Carregando processos…</div>;
  }

  const ativo = ws.processos.find((p) => p.id === ws.processoAtivoId) ?? ws.processos[0];
  const versoesDoAtivo = ativo ? ws.versoes.filter((v) => v.processoId === ativo.id) : [];
  const eventosDoAtivo = ativo ? ws.trilha.filter((e) => e.processoId === ativo.id) : [];

  async function handleCriar(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEditar || !objeto.trim()) return;
    await criarProcesso({
      numero: numero || `2027/${ws!.processos.length + 20}`,
      orgao: orgao || "IOEPA",
      objeto,
      modalidade,
      requisitante: requisitante || ws!.ator,
    });
    setObjeto("");
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-bold">Processos de contratação</h1>
          <div className="text-[13px] text-mudo">
            Central de governança: acompanhe etapas, artefatos versionados, pesquisa de preços e trilha de auditoria
          </div>
        </div>
        {ativo && (
          <button
            type="button"
            onClick={() => {
              enviarParaGerador({ orgao: ativo.orgao, objeto: ativo.objeto }, "etp", ativo.id);
              router.push("/gerar?tipo=etp");
            }}
            className="rounded-lg bg-rio px-3.5 py-2 text-sm font-semibold text-white hover:bg-rio-escuro"
          >
            + Gerar artefato para {ativo.numero}
          </button>
        )}
      </header>

      {/* Criar novo processo */}
      <form onSubmit={handleCriar} className="rounded-xl border border-linha bg-white p-4 grid gap-3 md:grid-cols-[120px_1fr_1fr_160px_auto] items-end">
        <label className="text-xs font-medium text-tinta-2">
          Nº Processo
          <input value={numero} onChange={(e) => setNumero(e.target.value)} className="mt-1 w-full rounded-md border border-linha px-2.5 py-1.5 text-sm" />
        </label>
        <label className="text-xs font-medium text-tinta-2">
          Órgão / Entidade
          <input value={orgao} onChange={(e) => setOrgao(e.target.value)} className="mt-1 w-full rounded-md border border-linha px-2.5 py-1.5 text-sm" />
        </label>
        <label className="text-xs font-medium text-tinta-2">
          Objeto da contratação
          <input
            value={objeto}
            onChange={(e) => setObjeto(e.target.value)}
            placeholder="Ex.: Aquisição de notebooks para fiscalização"
            className="mt-1 w-full rounded-md border border-linha px-2.5 py-1.5 text-sm"
          />
        </label>
        <label className="text-xs font-medium text-tinta-2">
          Modalidade
          <select value={modalidade} onChange={(e) => setModalidade(e.target.value)} className="mt-1 w-full rounded-md border border-linha px-2 py-1.5 text-sm">
            <option>Pregão Eletrônico</option>
            <option>Dispensa (art. 75)</option>
            <option>Inexigibilidade (art. 74)</option>
            <option>Concorrência</option>
          </select>
        </label>
        <button
          type="submit"
          disabled={!podeEditar || !objeto.trim()}
          className="rounded-lg bg-marinho px-4 py-2 text-sm font-semibold text-white hover:bg-marinho-2 disabled:opacity-40"
        >
          Criar processo
        </button>
      </form>

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        {/* Lista lateral de processos */}
        <div className="rounded-xl border border-linha bg-white p-3 space-y-2">
          <h3 className="px-2 pt-1 text-xs font-semibold uppercase tracking-wider text-mudo">Processos ({ws.processos.length})</h3>
          {ws.processos.map((p) => {
            const sel = p.id === ativo?.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => definirProcessoAtivo(p.id)}
                className={`w-full rounded-lg border p-3 text-left transition-colors ${
                  sel ? "border-rio bg-rio-claro/40" : "border-linha hover:border-rio/60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold">{p.numero}</span>
                  <span className="rounded-full bg-[#e8efff] px-2 py-0.5 text-[10.5px] font-semibold text-[#1d4ed8]">
                    {ETAPAS_FLUXO[p.etapaAtual - 1]}
                  </span>
                </div>
                <div className="mt-1 text-[13px] font-medium text-marinho">{p.objeto}</div>
                <div className="mt-1 text-[11.5px] text-mudo">
                  {p.valorEstimado ? moeda(p.valorEstimado) : "Valor a apurar"} · {p.modalidade}
                </div>
              </button>
            );
          })}
        </div>

        {/* Detalhe do processo selecionado */}
        {ativo && (
          <div className="space-y-4">
            <div className="rounded-xl border border-linha bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs text-rio-escuro font-semibold">Processo {ativo.numero}</span>
                  <h2 className="text-lg font-bold">{ativo.objeto}</h2>
                  <p className="text-xs text-mudo">
                    {ativo.orgao} · {ativo.modalidade} · Requisitante: {ativo.requisitante}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-mudo">Estimativa atual</div>
                  <div className="text-lg font-bold">{ativo.valorEstimado ? moeda(ativo.valorEstimado) : "—"}</div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {ETAPAS_FLUXO.map((etapa, i) => {
                  const num = i + 1;
                  const done = num < ativo.etapaAtual;
                  const now = num === ativo.etapaAtual;
                  return (
                    <span
                      key={etapa}
                      className={`rounded-md px-2.5 py-1 text-xs ${
                        now ? "bg-rio text-white font-semibold" : done ? "bg-rio-claro text-rio-escuro" : "bg-linha text-tinta-2"
                      }`}
                    >
                      {done ? "✓ " : ""}{etapa}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3.5 md:grid-cols-2">
              {/* Artefatos versionados */}
              <div className="rounded-xl border border-linha bg-white p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Artefatos versionados ({versoesDoAtivo.length})</h3>
                  <Link href="/auditoria" className="text-xs text-rio hover:underline">Comparar versões →</Link>
                </div>
                {versoesDoAtivo.length === 0 ? (
                  <p className="text-xs text-mudo">Nenhum artefato salvo neste processo ainda. Use o botão acima para gerar.</p>
                ) : (
                  <ul className="space-y-2 text-[13px]">
                    {versoesDoAtivo.map((v) => (
                      <li key={v.id} className="flex items-center justify-between border-b border-linha pb-2 last:border-none">
                        <div>
                          <b className="uppercase">{v.tipo}</b> · v{v.versao}{" "}
                          <span className="text-xs text-mudo">({v.autor})</span>
                          <div className="font-mono text-[11px] text-mudo">SHA-256 {v.hash.slice(0, 14)}…</div>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            v.status === "assinado"
                              ? "bg-rio-claro text-rio-escuro"
                              : v.status === "revisado"
                                ? "bg-[#e8efff] text-[#1d4ed8]"
                                : "bg-alerta text-alerta-borda"
                          }`}
                        >
                          {v.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Pesquisa de preços & segurança */}
              <div className="rounded-xl border border-linha bg-white p-4 space-y-3">
                <h3 className="text-sm font-semibold">Pesquisa de preços e trilha</h3>
                {ativo.pesquisaPreco ? (
                  <div className="rounded-lg bg-fundo p-3 text-xs space-y-1">
                    <div className="font-semibold text-marinho">
                      CATMAT {ativo.pesquisaPreco.codigoCatmat} · {moeda(ativo.pesquisaPreco.resumo.valorReferencia)} / {ativo.pesquisaPreco.unidade}
                    </div>
                    <div className="text-tinta-2">
                      {ativo.pesquisaPreco.resumo.validas} cotações válidas · critério: {ativo.pesquisaPreco.metodo} · total:{" "}
                      <b>{moeda(ativo.pesquisaPreco.resumo.valorEstimadoTotal)}</b>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-mudo">
                    Nenhuma pesquisa de preços vinculada.{" "}
                    <Link href="/precos" className="text-rio underline">Pesquisar no Compras.gov.br</Link>
                  </div>
                )}

                <div className="border-t border-linha pt-2.5 text-xs text-tinta-2 space-y-1">
                  <div>✓ {eventosDoAtivo.length} evento(s) encadeados na trilha SHA-256</div>
                  <div>✓ Segregação de funções ativa (perfil atual: <b>{ws.perfil}</b>)</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

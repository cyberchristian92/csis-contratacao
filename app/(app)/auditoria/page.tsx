"use client";

import { useEffect, useMemo, useState } from "react";
import { diffLinhas, verificarCadeia, type ResultadoVerificacaoCadeia } from "@/lib/trilha";
import { useWorkspace } from "../workspace-provider";

export default function PaginaAuditoria() {
  const { ws, carregado, restaurarDemonstracao } = useWorkspace();

  const [verificacao, setVerificacao] = useState<ResultadoVerificacaoCadeia | null>(null);
  const [simulacaoAdulterada, setSimulacaoAdulterada] = useState<ResultadoVerificacaoCadeia | null>(null);
  const [filtroProcesso, setFiltroProcesso] = useState("todos");
  const [versaoAId, setVersaoAId] = useState("");
  const [versaoBId, setVersaoBId] = useState("");

  useEffect(() => {
    if (ws) {
      verificarCadeia(ws.trilha).then(setVerificacao);
      if (ws.versoes.length >= 2 && !versaoAId && !versaoBId) {
        setVersaoAId(ws.versoes[1].id);
        setVersaoBId(ws.versoes[0].id);
      } else if (ws.versoes.length === 1 && !versaoBId) {
        setVersaoAId(ws.versoes[0].id);
        setVersaoBId(ws.versoes[0].id);
      }
    }
  }, [ws, versaoAId, versaoBId]);

  const eventosFiltrados = useMemo(() => {
    if (!ws) return [];
    const lista = filtroProcesso === "todos" ? ws.trilha : ws.trilha.filter((e) => e.processoId === filtroProcesso);
    return [...lista].reverse();
  }, [ws, filtroProcesso]);

  const versaoA = ws?.versoes.find((v) => v.id === versaoAId);
  const versaoB = ws?.versoes.find((v) => v.id === versaoBId);
  const diff = useMemo(() => {
    if (!versaoA || !versaoB) return [];
    return diffLinhas(versaoA.textoPlano, versaoB.textoPlano);
  }, [versaoA, versaoB]);

  if (!carregado || !ws) {
    return <div className="p-6 text-sm text-mudo">Carregando trilha de auditoria…</div>;
  }

  async function reverificar() {
    setSimulacaoAdulterada(null);
    const res = await verificarCadeia(ws!.trilha);
    setVerificacao(res);
  }

  async function testarDeteccaoAdulteracao() {
    if (ws!.trilha.length === 0) return;
    const copiaAdulterada = ws!.trilha.map((e, i) =>
      i === 0 ? { ...e, detalhe: `${e.detalhe} [ALTERADO INDEVIDAMENTE]` } : e,
    );
    const res = await verificarCadeia(copiaAdulterada);
    setSimulacaoAdulterada(res);
  }

  function exportarPacoteTce() {
    const pacote = {
      exportadoEm: new Date().toISOString(),
      padrao: "CSIS Contrata+ · Trilha encadeada SHA-256 (compatível com auditoria TCE/CGE)",
      integridade: verificacao,
      processos: ws!.processos,
      versoes: ws!.versoes.map(({ resultado: _omit, ...meta }) => meta),
      trilha: ws!.trilha,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(pacote, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `trilha-auditoria-csis-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-bold">Auditoria, versões e não repúdio</h1>
          <div className="text-[13px] text-mudo">
            Trilha append-only encadeada por SHA-256, verificador de integridade e comparador de versões (diff)
          </div>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button type="button" onClick={reverificar} className="rounded-lg border border-linha bg-white px-3.5 py-2 text-xs font-semibold hover:border-rio">
            Verificar integridade agora
          </button>
          <button type="button" onClick={testarDeteccaoAdulteracao} className="rounded-lg border border-linha bg-white px-3.5 py-2 text-xs font-semibold hover:border-alerta-borda">
            Simular teste de adulteração
          </button>
          <button type="button" onClick={exportarPacoteTce} className="rounded-lg bg-marinho px-3.5 py-2 text-xs font-semibold text-white hover:bg-marinho-2">
            Exportar pacote TCE (JSON)
          </button>
          <button type="button" onClick={() => window.print()} className="rounded-lg border border-linha bg-white px-3.5 py-2 text-xs font-semibold">
            Imprimir / PDF
          </button>
        </div>
      </header>

      {/* Selo criptográfico ao vivo */}
      {verificacao && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-semibold flex flex-wrap items-center justify-between gap-2 ${
            verificacao.integra
              ? "border-[#b5e1f1] bg-rio-claro text-rio-escuro"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          <span>
            {verificacao.integra
              ? `⛨ Cadeia íntegra: ${verificacao.eventosVerificados} evento(s) verificados ponta a ponta via SHA-256.`
              : `⚠️ ${verificacao.motivo}`}
          </span>
          <span className="font-mono text-xs">Raiz: {verificacao.hashRaiz.slice(0, 20)}…</span>
        </div>
      )}

      {simulacaoAdulterada && (
        <div className="rounded-xl border border-alerta-borda bg-alerta px-4 py-3 text-xs text-alerta-borda">
          <b>Teste de detecção (sem alterar seus dados reais):</b> {simulacaoAdulterada.motivo}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Trilha encadeada */}
        <div className="rounded-xl border border-linha bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Trilha de eventos ({eventosFiltrados.length})</h3>
            <select
              value={filtroProcesso}
              onChange={(e) => setFiltroProcesso(e.target.value)}
              className="rounded-md border border-linha px-2 py-1 text-xs"
            >
              <option value="todos">Todos os processos</option>
              {ws.processos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.numero}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-[540px] overflow-y-auto pr-1 space-y-3">
            {eventosFiltrados.map((ev) => (
              <div key={ev.id} className="relative border-l-2 border-rio pl-4 pb-2">
                <span className="absolute -left-[6px] top-1 h-2.5 w-2.5 rounded-full bg-rio" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b className="text-[13px]">#{ev.seq} · {ev.acao}</b>
                  <span className="text-[11px] text-mudo">{new Date(ev.timestamp).toLocaleString("pt-BR")}</span>
                </div>
                <div className="text-xs text-tinta-2">
                  {ev.ator} <span className="rounded bg-fundo px-1.5 py-0.5 text-[10.5px]">{ev.perfil}</span>
                </div>
                <p className="mt-1 text-xs text-marinho">{ev.detalhe}</p>
                <div className="mt-1 font-mono text-[10.5px] text-mudo break-all">
                  hash {ev.hash.slice(0, 14)}… ← prev {ev.prevHash.slice(0, 14)}…
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Comparador de versões (diff) */}
        <div className="rounded-xl border border-linha bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Comparar versões de artefatos (diff)</h3>
            <button type="button" onClick={restaurarDemonstracao} className="no-print text-[11px] text-mudo underline hover:text-marinho">
              Restaurar dados de exemplo
            </button>
          </div>

          {ws.versoes.length === 0 ? (
            <p className="text-xs text-mudo">Nenhuma versão salva para comparar.</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="font-medium text-tinta-2">
                  Versão anterior
                  <select
                    value={versaoAId}
                    onChange={(e) => setVersaoAId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-linha px-2 py-1.5"
                  >
                    {ws.versoes.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.tipo.toUpperCase()} v{v.versao} · {v.autor} ({v.status})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="font-medium text-tinta-2">
                  Versão comparada
                  <select
                    value={versaoBId}
                    onChange={(e) => setVersaoBId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-linha px-2 py-1.5"
                  >
                    {ws.versoes.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.tipo.toUpperCase()} v{v.versao} · {v.autor} ({v.status})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {versaoA && versaoB && (
                <div className="text-[11px] font-mono text-mudo space-y-0.5">
                  <div>A: {versaoA.hash.slice(0, 24)}…</div>
                  <div>B: {versaoB.hash.slice(0, 24)}…</div>
                </div>
              )}

              <div className="max-h-[430px] overflow-y-auto rounded-lg border border-linha bg-fundo p-3 font-serif text-[13px] space-y-1">
                {diff.map((l, i) => (
                  <div
                    key={i}
                    className={
                      l.tipo === "removido"
                        ? "rounded bg-red-100 px-2 py-0.5 text-red-900 line-through"
                        : l.tipo === "adicionado"
                          ? "rounded bg-emerald-100 px-2 py-0.5 text-emerald-950"
                          : "px-2 py-0.5 text-tinta-2"
                    }
                  >
                    {l.tipo === "removido" ? "− " : l.tipo === "adicionado" ? "+ " : "  "}
                    {l.texto || "\u00A0"}
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-mudo">
                Nenhuma versão é sobrescrita. Cada edição manual ou geração por IA cria uma nova versão com SHA-256 próprio.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

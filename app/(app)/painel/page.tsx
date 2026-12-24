"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LISTA_ARTEFATOS } from "@/lib/artefatos";
import { ETAPAS_FLUXO } from "@/lib/armazenamento";
import { moeda } from "@/lib/precos";
import { TIPOS_CONTRATACAO } from "@/lib/tr-escolha";
import { verificarCadeia, type ResultadoVerificacaoCadeia } from "@/lib/trilha";
import { useWorkspace } from "../workspace-provider";

export default function Painel() {
  const { ws, carregado, definirProcessoAtivo } = useWorkspace();
  const [integridade, setIntegridade] = useState<ResultadoVerificacaoCadeia | null>(null);

  useEffect(() => {
    if (ws) verificarCadeia(ws.trilha).then(setIntegridade);
  }, [ws]);

  if (!carregado || !ws) {
    return <div className="p-6 text-sm text-mudo">Carregando painel de contratações…</div>;
  }

  const hoje = new Date();
  const contratosVencendo = ws.contratos.filter((c) => {
    const dias = Math.ceil((new Date(c.vigenciaFim).getTime() - hoje.getTime()) / 86_400_000);
    return dias <= 60;
  });
  const totalOcorrencias = ws.contratos.reduce(
    (n, c) => n + c.diario.filter((d) => d.tipo === "ocorrencia").length,
    0,
  );
  const processoAtivo = ws.processos.find((p) => p.id === ws.processoAtivoId) ?? ws.processos[0];

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-bold">Painel de contratações</h1>
          <div className="text-[13px] text-mudo">
            Ciclo completo da Lei nº 14.133/2021 com modelos oficiais da PGE e trilha SHA-256
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/precos" className="rounded-lg border border-linha bg-white px-3.5 py-2 text-sm font-semibold hover:border-rio">
            Pesquisar preços
          </Link>
          <Link href="/nova" className="rounded-lg bg-rio px-3.5 py-2 text-sm font-semibold text-white hover:bg-rio-escuro">
            + Nova contratação
          </Link>
          <Link href="/gerar" className="rounded-lg border border-linha bg-white px-3.5 py-2 text-sm font-semibold hover:border-rio">
            Gerar artefato com IA
          </Link>
        </div>
      </header>

      {/* Ações rápidas principais: fazer o documento sem atrito */}
      <section className="rounded-xl border border-linha bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-marinho">Começar pelos modelos oficiais da PGE</h2>
          <Link href="/gerar" className="text-xs font-semibold text-rio-escuro hover:underline">
            Ver todos os artefatos
          </Link>
        </div>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { href: "/gerar?tipo=dfd", titulo: "Criar DFD", sub: "Demanda inicial" },
            { href: "/gerar?tipo=etp", titulo: "Criar ETP", sub: "Estudo preliminar" },
            { href: "/gerar?tipo=riscos", titulo: "Mapa de Riscos", sub: "Riscos e mitigação" },
            { href: "/gerar?tipo=tr", titulo: "Criar TR", sub: "5 modelos da PGE" },
            { href: "/precos", titulo: "Pesquisar Preços", sub: "Compras.gov.br" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg border border-linha bg-fundo/70 p-3 transition-colors hover:border-rio hover:bg-white"
            >
              <div className="text-sm font-bold text-marinho">{item.titulo}</div>
              <div className="mt-0.5 text-xs text-tinta-2">{item.sub}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* KPIs reais do workspace */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="text-xs text-mudo">Processos cadastrados</div>
          <div className="mt-1 text-2xl font-bold">{ws.processos.length}</div>
          <span className="mt-1.5 inline-flex rounded-full bg-[#e8efff] px-2 py-0.5 text-[11px] font-semibold text-[#1d4ed8]">
            {ws.versoes.length} versões registradas
          </span>
        </div>
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="text-xs text-mudo">Valor em planejamento</div>
          <div className="mt-1 text-2xl font-bold">
            {moeda(ws.processos.reduce((s, p) => s + (p.valorEstimado || 0), 0))}
          </div>
          <span className="mt-1.5 inline-flex rounded-full bg-rio-claro px-2 py-0.5 text-[11px] font-semibold text-rio-escuro">
            Base Compras.gov.br / PNCP
          </span>
        </div>
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="text-xs text-mudo">Contratos vigentes</div>
          <div className="mt-1 text-2xl font-bold">{ws.contratos.length}</div>
          <span className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${contratosVencendo.length ? "bg-alerta text-alerta-borda" : "bg-rio-claro text-rio-escuro"}`}>
            {contratosVencendo.length} vencem em até 60d · {totalOcorrencias} ocorrência(s)
          </span>
        </div>
        <Link href="/auditoria" className="rounded-xl border border-linha bg-white p-4 hover:border-rio">
          <div className="text-xs text-mudo">Integridade da trilha</div>
          <div className="mt-1 text-2xl font-bold">
            {integridade ? (integridade.integra ? "100%" : "ALERTA") : "…"}
          </div>
          <span className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${integridade?.integra !== false ? "bg-rio-claro text-rio-escuro" : "bg-red-100 text-red-700"}`}>
            {integridade ? `${integridade.eventosVerificados} eventos SHA-256 verificados` : "Calculando…"}
          </span>
        </Link>
      </div>

      {/* Fluxo do processo ativo */}
      {processoAtivo && (
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">
                Fluxo em andamento: <span className="text-rio-escuro">{processoAtivo.numero}</span> — {processoAtivo.objeto}
              </h3>
              <p className="text-xs text-mudo">{processoAtivo.orgao} · {processoAtivo.modalidade}</p>
            </div>
            <Link href="/processos" className="text-xs font-semibold text-rio hover:underline">
              Gerenciar processos →
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ETAPAS_FLUXO.map((etapa, idx) => {
              const num = idx + 1;
              const concluida = num < processoAtivo.etapaAtual;
              const atual = num === processoAtivo.etapaAtual;
              return (
                <span
                  key={etapa}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    atual
                      ? "bg-rio text-white"
                      : concluida
                        ? "bg-rio-claro text-rio-escuro"
                        : "bg-linha text-tinta-2"
                  }`}
                >
                  {concluida ? "✓ " : ""}{num}. {etapa}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Tabela de processos + Alertas */}
      <div className="grid gap-3.5 lg:grid-cols-[1.45fr_1fr]">
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Processos por etapa</h3>
            <Link href="/processos" className="text-xs text-rio hover:underline">Ver todos</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-linha text-left text-xs text-mudo">
                  <th className="py-2 pr-2">Processo</th>
                  <th className="py-2 pr-2">Objeto</th>
                  <th className="py-2 pr-2">Etapa</th>
                  <th className="py-2">Progresso</th>
                </tr>
              </thead>
              <tbody>
                {ws.processos.map((p) => {
                  const pct = Math.round((p.etapaAtual / ETAPAS_FLUXO.length) * 100);
                  const ativo = p.id === ws.processoAtivoId;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => definirProcessoAtivo(p.id)}
                      className={`cursor-pointer border-b border-linha last:border-none ${ativo ? "bg-rio-claro/40" : "hover:bg-fundo"}`}
                    >
                      <td className="py-2.5 pr-2 font-mono text-xs whitespace-nowrap">{p.numero}</td>
                      <td className="py-2.5 pr-2">{p.objeto}</td>
                      <td className="py-2.5 pr-2 whitespace-nowrap">
                        <span className="rounded-full bg-[#e8efff] px-2 py-0.5 text-[11px] font-semibold text-[#1d4ed8]">
                          {ETAPAS_FLUXO[p.etapaAtual - 1] ?? "Início"}
                        </span>
                      </td>
                      <td className="py-2.5 w-28">
                        <div className="h-2 overflow-hidden rounded-full bg-linha">
                          <div className="h-full bg-rio" style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-linha bg-white p-4">
          <h3 className="mb-2.5 text-sm font-semibold">Alertas operacionais e prazos</h3>
          <ul className="space-y-2.5 text-[13px]">
            {contratosVencendo.map((c) => {
              const dias = Math.ceil((new Date(c.vigenciaFim).getTime() - hoje.getTime()) / 86_400_000);
              return (
                <li key={c.id} className="flex items-start gap-2">
                  <span className="mt-0.5 rounded-full bg-red-100 px-1.5 text-[11px] font-bold text-red-700">!</span>
                  <span>
                    Contrato <b>{c.numero}</b> ({c.objeto}) vence em <b>{dias} dias</b>. Avaliar prorrogação (art. 107).
                  </span>
                </li>
              );
            })}
            {ws.processos
              .filter((p) => p.prazoDias < 0)
              .map((p) => (
                <li key={p.id} className="flex items-start gap-2">
                  <span className="mt-0.5 rounded-full bg-alerta px-1.5 text-[11px] font-bold text-alerta-borda">!</span>
                  <span>
                    Processo <b>{p.numero}</b> com etapa atrasada ({Math.abs(p.prazoDias)}d).
                  </span>
                </li>
              ))}
            <li className="flex items-start gap-2">
              <span className="mt-0.5 rounded-full bg-rio-claro px-1.5 text-[11px] font-bold text-rio-escuro">✓</span>
              <span>
                Base oficial da Lei 14.133/2021 carregada (1.435 dispositivos) e API de preços do Compras.gov.br integrada.
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Modelos oficiais da PGE e demais artefatos */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-tinta-2">Gerar artefatos da Lei nº 14.133/2021</h3>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-mudo">Atalhos TR (PGE):</span>
            {TIPOS_CONTRATACAO.map((t) => (
              <Link
                key={t.id}
                href={`/gerar?tipo=tr&contratacao=${t.id}`}
                className="rounded-md border border-linha bg-white px-2.5 py-1 font-medium text-marinho hover:border-rio hover:text-rio-escuro"
              >
                {t.rotulo.split(" (")[0]}
              </Link>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LISTA_ARTEFATOS.map((a) => (
            <Link key={a.tipo} href={`/gerar?tipo=${a.tipo}`} className="rounded-xl border border-linha bg-white p-4 hover:border-rio">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-mudo">{a.sigla}</span>
                <div className="flex items-center gap-1.5">
                  {a.modeloPge && (
                    <span className="rounded bg-rio-claro px-1.5 py-0.5 text-[10px] font-medium text-rio-escuro">
                      PGE .docx
                    </span>
                  )}
                  <span className="rounded bg-fundo px-1.5 py-0.5 text-[10px] capitalize text-tinta-2">{a.fase}</span>
                </div>
              </div>
              <div className="mt-1.5 text-[15px] font-bold">{a.nome}</div>
              <p className="mt-1 text-[12.5px] text-tinta-2">{a.descricao}</p>
              <span className="mt-2.5 inline-block text-xs font-semibold text-rio-escuro">
                Abrir no gerador
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

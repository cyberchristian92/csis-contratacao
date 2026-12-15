"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { moeda } from "@/lib/precos";
import { useWorkspace } from "../workspace-provider";

export default function PaginaContratos() {
  const router = useRouter();
  const { ws, carregado, podeEditar, registrarEventoFiscal, criarContrato, enviarParaGerador } = useWorkspace();

  const [selecionadoId, setSelecionadoId] = useState<string>("");
  const [tipoEv, setTipoEv] = useState<"ateste" | "ocorrencia" | "notificacao" | "aditivo">("ocorrencia");
  const [descEv, setDescEv] = useState("");
  const [evidenciaTexto, setEvidenciaTexto] = useState("");

  // Novo contrato
  const [novoNum, setNovoNum] = useState("042/2027");
  const [novoObj, setNovoObj] = useState("");
  const [novaContratada, setNovaContratada] = useState("");
  const [novoValor, setNovoValor] = useState("180000");
  const [novaVigencia, setNovaVigencia] = useState("2027-12-31");

  if (!carregado || !ws) {
    return <div className="p-6 text-sm text-mudo">Carregando execução contratual…</div>;
  }

  const ativo = ws.contratos.find((c) => c.id === selecionadoId) ?? ws.contratos[0];
  const hoje = new Date();

  function diasAte(dataIso: string) {
    return Math.ceil((new Date(dataIso).getTime() - hoje.getTime()) / 86_400_000);
  }

  async function handleRegistrar(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEditar || !ativo || !descEv.trim()) return;
    await registrarEventoFiscal(
      ativo.id,
      {
        data: new Date().toISOString().slice(0, 10),
        tipo: tipoEv,
        descricao: descEv.trim(),
      },
      evidenciaTexto,
    );
    setDescEv("");
    setEvidenciaTexto("");
  }

  async function handleCriarContrato(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEditar || !novoObj.trim() || !novaContratada.trim()) return;
    await criarContrato({
      numero: novoNum.trim() || `00${ws!.contratos.length + 1}/2027`,
      processoNumero: "2027/014",
      objeto: novoObj.trim(),
      contratada: novaContratada.trim(),
      fiscal: ws!.ator,
      vigenciaFim: novaVigencia,
      garantiaFim: novaVigencia,
      valorGlobal: Number(novoValor) || 0,
      saldoPercentual: 100,
    });
    setNovoObj("");
    setNovaContratada("");
  }

  function gerarRelatorioFiscal() {
    if (!ativo) return;
    const resumoDiario = ativo.diario
      .slice(0, 5)
      .map((d) => `${d.data} [${d.tipo}]: ${d.descricao} (hash ${d.evidenciaHash})`)
      .join(" | ");
    enviarParaGerador(
      {
        orgao: "Imprensa Oficial do Estado do Pará (IOEPA)",
        objeto: `Contrato ${ativo.numero} — ${ativo.objeto} (Contratada: ${ativo.contratada})`,
        valor: `Valor global ${moeda(ativo.valorGlobal)}; saldo disponível de ${ativo.saldoPercentual}%`,
        prazo: `Vigência até ${ativo.vigenciaFim}; garantia até ${ativo.garantiaFim}`,
        contexto: resumoDiario || `Fiscal responsável: ${ativo.fiscal}`,
      },
      "fiscalizacao",
    );
    router.push("/gerar?tipo=fiscalizacao");
  }

  const vencendo60 = ws.contratos.filter((c) => diasAte(c.vigenciaFim) <= 60).length;
  const garantias30 = ws.contratos.filter((c) => diasAte(c.garantiaFim) <= 45).length;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-bold">Execução contratual (Módulo 4)</h1>
          <div className="text-[13px] text-mudo">
            Vigência, garantias, medições, diário do fiscal com hash de evidências, aditivos e rito do art. 158
          </div>
        </div>
        {ativo && (
          <button
            type="button"
            onClick={gerarRelatorioFiscal}
            className="rounded-lg bg-rio px-3.5 py-2 text-sm font-semibold text-white hover:bg-rio-escuro"
          >
            Gerar Relatório de Fiscalização / Aditivo →
          </button>
        )}
      </header>

      {/* KPIs */}
      <div className="grid gap-3.5 sm:grid-cols-4">
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="text-xs text-mudo">Contratos ativos</div>
          <div className="mt-1 text-2xl font-bold">{ws.contratos.length}</div>
        </div>
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="text-xs text-mudo">Carteira contratada</div>
          <div className="mt-1 text-2xl font-bold">{moeda(ws.contratos.reduce((s, c) => s + c.valorGlobal, 0))}</div>
        </div>
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="text-xs text-mudo">Vigência ≤ 60 dias</div>
          <div className="mt-1 text-2xl font-bold text-alerta-borda">{vencendo60}</div>
        </div>
        <div className="rounded-xl border border-linha bg-white p-4">
          <div className="text-xs text-mudo">Garantias próximas</div>
          <div className="mt-1 text-2xl font-bold">{garantias30}</div>
        </div>
      </div>

      {/* Tabela de contratos */}
      <div className="rounded-xl border border-linha bg-white p-4 overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-linha text-left text-xs text-mudo">
              <th className="py-2 pr-2">Contrato</th>
              <th className="py-2 pr-2">Objeto / Contratada</th>
              <th className="py-2 pr-2">Fiscal</th>
              <th className="py-2 pr-2">Vigência</th>
              <th className="py-2 pr-2">Saldo</th>
              <th className="py-2">Situação</th>
            </tr>
          </thead>
          <tbody>
            {ws.contratos.map((c) => {
              const dVig = diasAte(c.vigenciaFim);
              const dGar = diasAte(c.garantiaFim);
              const oc = c.diario.filter((d) => d.tipo === "ocorrencia").length;
              const sel = c.id === ativo?.id;
              return (
                <tr
                  key={c.id}
                  onClick={() => setSelecionadoId(c.id)}
                  className={`cursor-pointer border-b border-linha last:border-none ${sel ? "bg-rio-claro/40" : "hover:bg-fundo"}`}
                >
                  <td className="py-2.5 pr-2 font-mono text-xs font-semibold whitespace-nowrap">{c.numero}</td>
                  <td className="py-2.5 pr-2">
                    <div className="font-medium">{c.objeto}</div>
                    <div className="text-[11.5px] text-mudo">{c.contratada} · {moeda(c.valorGlobal)}</div>
                  </td>
                  <td className="py-2.5 pr-2 whitespace-nowrap">{c.fiscal}</td>
                  <td className="py-2.5 pr-2 whitespace-nowrap">{c.vigenciaFim}</td>
                  <td className="py-2.5 pr-2 whitespace-nowrap font-semibold">{c.saldoPercentual}%</td>
                  <td className="py-2.5 whitespace-nowrap">
                    {dVig <= 60 ? (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                        vence em {dVig}d
                      </span>
                    ) : dGar <= 45 ? (
                      <span className="rounded-full bg-alerta px-2 py-0.5 text-[11px] font-semibold text-alerta-borda">
                        garantia em {dGar}d
                      </span>
                    ) : oc > 0 ? (
                      <span className="rounded-full bg-alerta px-2 py-0.5 text-[11px] font-semibold text-alerta-borda">
                        {oc} ocorrência(s)
                      </span>
                    ) : (
                      <span className="rounded-full bg-rio-claro px-2 py-0.5 text-[11px] font-semibold text-rio-escuro">
                        regular
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Diário do fiscal + Ações */}
      {ativo && (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="rounded-xl border border-linha bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Diário do fiscal: Contrato {ativo.numero}</h3>
              <span className="text-xs text-mudo">Fiscal: {ativo.fiscal}</span>
            </div>

            <form onSubmit={handleRegistrar} className="space-y-2 rounded-lg border border-linha bg-fundo p-3">
              <div className="flex flex-wrap gap-2">
                <select
                  value={tipoEv}
                  onChange={(e) => setTipoEv(e.target.value as "ateste" | "ocorrencia" | "notificacao" | "aditivo")}
                  className="rounded-md border border-linha bg-white px-2.5 py-1.5 text-xs font-medium"
                >
                  <option value="ocorrencia">Ocorrência / descumprimento</option>
                  <option value="ateste">Medição / ateste</option>
                  <option value="notificacao">Notificação (art. 158)</option>
                  <option value="aditivo">Solicitação de aditivo / prorrogação</option>
                </select>
                <input
                  value={evidenciaTexto}
                  onChange={(e) => setEvidenciaTexto(e.target.value)}
                  placeholder="Referência de evidência/anexo (gera hash SHA-256)"
                  className="flex-1 min-w-[200px] rounded-md border border-linha bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={descEv}
                onChange={(e) => setDescEv(e.target.value)}
                placeholder="Descreva a ocorrência, medição ou providência fiscalizada…"
                className="w-full rounded-md border border-linha bg-white px-2.5 py-1.5 text-sm"
              />
              <button
                type="submit"
                disabled={!podeEditar || !descEv.trim()}
                className="rounded-md bg-marinho px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-marinho-2 disabled:opacity-40"
              >
                Registrar no diário e na trilha SHA-256
              </button>
            </form>

            {ativo.diario.length === 0 ? (
              <p className="text-xs text-mudo">Nenhum registro no diário deste contrato ainda.</p>
            ) : (
              <ul className="space-y-2.5 text-[13px]">
                {ativo.diario.map((ev) => (
                  <li key={ev.id} className="rounded-lg border border-linha p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-rio-claro px-2 py-0.5 text-[11px] font-semibold uppercase text-rio-escuro">
                        {ev.tipo}
                      </span>
                      <span className="text-xs text-mudo">{ev.data} · {ev.autor}</span>
                    </div>
                    <p className="mt-1.5">{ev.descricao}</p>
                    <div className="mt-1 font-mono text-[11px] text-mudo">evidência sha256:{ev.evidenciaHash}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-[#c3e6f3] bg-gradient-to-b from-[#eef9fd] to-white p-4 space-y-2.5">
              <h3 className="text-sm font-semibold">Conformidade contratual (Lei 14.133)</h3>
              <ul className="space-y-2 text-[13px] text-tinta-2">
                {diasAte(ativo.vigenciaFim) <= 60 && (
                  <li>✦ <b>Art. 107:</b> Vigência próxima do fim ({ativo.vigenciaFim}). Avaliar vantagem econômica da prorrogação ou nova licitação.</li>
                )}
                {ativo.diario.some((d) => d.tipo === "ocorrencia") && (
                  <li>✦ <b>Art. 158:</b> Há ocorrência aberta. Notificar a contratada garantindo prazo de defesa prévia antes de aplicar glosa ou sanção.</li>
                )}
                <li>✦ <b>Art. 117:</b> Todos os registros do fiscal geram hash SHA-256 encadeado na trilha de auditoria do órgão.</li>
              </ul>
            </div>

            <form onSubmit={handleCriarContrato} className="rounded-xl border border-linha bg-white p-4 space-y-2.5">
              <h3 className="text-sm font-semibold">Cadastrar novo contrato</h3>
              <div className="grid grid-cols-2 gap-2">
                <input value={novoNum} onChange={(e) => setNovoNum(e.target.value)} placeholder="Nº contrato" className="rounded-md border border-linha px-2.5 py-1.5 text-xs" />
                <input type="date" value={novaVigencia} onChange={(e) => setNovaVigencia(e.target.value)} className="rounded-md border border-linha px-2.5 py-1.5 text-xs" />
              </div>
              <input value={novoObj} onChange={(e) => setNovoObj(e.target.value)} placeholder="Objeto do contrato" className="w-full rounded-md border border-linha px-2.5 py-1.5 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input value={novaContratada} onChange={(e) => setNovaContratada(e.target.value)} placeholder="Empresa contratada" className="rounded-md border border-linha px-2.5 py-1.5 text-xs" />
                <input value={novoValor} onChange={(e) => setNovoValor(e.target.value.replace(/\D/g, ""))} placeholder="Valor global (R$)" className="rounded-md border border-linha px-2.5 py-1.5 text-xs" />
              </div>
              <button
                type="submit"
                disabled={!podeEditar || !novoObj.trim() || !novaContratada.trim()}
                className="w-full rounded-md border border-linha py-1.5 text-xs font-semibold hover:border-rio disabled:opacity-40"
              >
                + Cadastrar contrato
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

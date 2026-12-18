"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { Artefato, TipoArtefato } from "@/lib/artefatos";
import type { Dispositivo } from "@/lib/corpus";
import type { ResultadoGeracao } from "@/lib/gerar";
import type { ParagrafoVerificado } from "@/lib/citacoes";
import { sha256 } from "@/lib/integridade";
import { serializarResultadoParaTexto } from "@/lib/armazenamento";
import { useWorkspace } from "../workspace-provider";
import { baixar, exportarParaDocx, MIME_DOCX, MODELO_PGE_POR_ARTEFATO, paraMarkdown } from "./exportar";

type Campo = { id: string; rotulo: string; exemplo: string };
type Modelo = { id: string; nome: string };

type Props = {
  artefatos: Artefato[];
  campos: Campo[];
  modelos: Modelo[];
};

const CHAVE_RASCUNHO = "contrata:rascunho";

export default function Gerador({ artefatos, campos, modelos }: Props) {
  const params = useSearchParams();
  const { ws, podeEditar, podeAssinar, definirProcessoAtivo, salvarVersaoArtefato, assinarVersao } = useWorkspace();

  const inicial = (params.get("tipo") as TipoArtefato) || "etp";
  const [tipo, setTipo] = useState<TipoArtefato>(artefatos.some((a) => a.tipo === inicial) ? inicial : "etp");
  const [modelo, setModelo] = useState(modelos[0].id);
  const [dados, setDados] = useState<Record<string, string>>({});
  const [carregando, setCarregando] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [avisoSalvo, setAvisoSalvo] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoGeracao | null>(null);
  const [versaoSalvaId, setVersaoSalvaId] = useState<string | null>(null);
  const [revisadas, setRevisadas] = useState<Record<string, boolean>>({});
  const [fonteAberta, setFonteAberta] = useState<string | null>(null);
  const [editandoSecao, setEditandoSecao] = useState<string | null>(null);
  const [textoEdicao, setTextoEdicao] = useState("");

  const art = useMemo(() => artefatos.find((a) => a.tipo === tipo)!, [artefatos, tipo]);
  const processoAtivoId = ws?.processoAtivoId ?? "";

  useEffect(() => {
    const t = params.get("tipo") as TipoArtefato | null;
    if (t && artefatos.some((a) => a.tipo === t)) setTipo(t);
  }, [params, artefatos]);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE_RASCUNHO);
      if (salvo) setDados(JSON.parse(salvo));
    } catch {}
  }, []);

  useEffect(() => {
    if (ws?.rascunhoPrePreenchido) {
      setDados((prev) => ({ ...prev, ...ws.rascunhoPrePreenchido!.dados }));
      if (ws.rascunhoPrePreenchido.tipo) setTipo(ws.rascunhoPrePreenchido.tipo);
    }
  }, [ws?.rascunhoPrePreenchido]);

  useEffect(() => {
    localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(dados));
  }, [dados]);

  const versoesExistentes = useMemo(() => {
    if (!ws || !processoAtivoId) return [];
    return ws.versoes.filter((v) => v.processoId === processoAtivoId && v.tipo === tipo);
  }, [ws, processoAtivoId, tipo]);

  async function gerar() {
    if (!podeEditar) return;
    setCarregando(true);
    setErro(null);
    setAvisoSalvo(null);
    setResultado(null);
    setVersaoSalvaId(null);
    setRevisadas({});
    try {
      const r = await fetch("/api/gerar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tipo, modelo, dados }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro ?? "Falha ao gerar.");
      setResultado(j);
      if (processoAtivoId) {
        const salva = await salvarVersaoArtefato({
          processoId: processoAtivoId,
          resultado: j,
          status: "rascunho",
          acao: "Artefato gerado por IA",
          detalhe: `${art.sigla} gerado com ${j.relatorio.coberturaPercentual}% de cobertura verificada.`,
        });
        setVersaoSalvaId(salva.id);
        setAvisoSalvo(`Salvo automaticamente como ${art.sigla} v${salva.versao} na trilha do processo.`);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setCarregando(false);
    }
  }

  function carregarUltimaVersao() {
    const ultima = versoesExistentes[0];
    if (!ultima) return;
    setResultado(ultima.resultado);
    setVersaoSalvaId(ultima.id);
    setErro(null);
    setAvisoSalvo(`Carregada versão ${ultima.versao} (${ultima.status}) do processo.`);
    if (ultima.status !== "rascunho") {
      const rev: Record<string, boolean> = {};
      for (const s of art.secoes) rev[s.id] = true;
      setRevisadas(rev);
    } else {
      setRevisadas({});
    }
  }

  function iniciarEdicao(secaoId: string) {
    if (!resultado || !podeEditar) return;
    const sec = resultado.secoes.find((s) => s.id === secaoId);
    setEditandoSecao(secaoId);
    setTextoEdicao((sec?.paragrafos ?? []).map((p) => p.texto).join("\n\n"));
  }

  async function salvarEdicaoSecao(secaoId: string) {
    if (!resultado) return;
    const novosParagrafos: ParagrafoVerificado[] = textoEdicao
      .split(/\n{2,}/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((texto, idx) => {
        const antigo = resultado.secoes.find((s) => s.id === secaoId)?.paragrafos[idx];
        return {
          texto,
          fontes: antigo?.fontes ?? [],
          descartadas: [],
          status: antigo?.status ?? "sem_fonte",
        };
      });

    const secoesAtualizadas = resultado.secoes.map((s) =>
      s.id === secaoId ? { ...s, paragrafos: novosParagrafos } : s,
    );
    const todos = secoesAtualizadas.flatMap((s) => s.paragrafos);
    const semFonte = todos.filter((p) => p.status === "sem_fonte").length;
    const atualizado: ResultadoGeracao = {
      ...resultado,
      secoes: secoesAtualizadas,
      relatorio: {
        ...resultado.relatorio,
        totalParagrafos: todos.length,
        semFonte,
        coberturaPercentual: todos.length ? Math.round(((todos.length - semFonte) / todos.length) * 100) : 0,
      },
    };
    atualizado.hash = await sha256(serializarResultadoParaTexto(atualizado));
    setResultado(atualizado);
    setEditandoSecao(null);

    if (processoAtivoId) {
      const todasOk = art.secoes.every((s) => revisadas[s.id]);
      const salva = await salvarVersaoArtefato({
        processoId: processoAtivoId,
        resultado: atualizado,
        status: todasOk ? "revisado" : "rascunho",
        acao: "Seção editada manualmente",
        detalhe: `Seção ${secaoId} atualizada por ${ws?.ator ?? "usuário"}.`,
      });
      setVersaoSalvaId(salva.id);
      setAvisoSalvo(`Nova versão ${art.sigla} v${salva.versao} gravada na trilha com novo SHA-256.`);
    }
  }

  async function registrarAssinatura() {
    if (!resultado || !podeAssinar) return;
    let alvoId = versaoSalvaId;
    if (!alvoId && processoAtivoId) {
      const salva = await salvarVersaoArtefato({
        processoId: processoAtivoId,
        resultado,
        status: "revisado",
        acao: "Versão consolidada para aprovação",
        detalhe: `Consolidação prévia à assinatura de ${art.sigla}.`,
      });
      alvoId = salva.id;
      setVersaoSalvaId(salva.id);
    }
    if (alvoId) {
      await assinarVersao(alvoId);
      setAvisoSalvo("Aprovação vinculada ao hash SHA-256 da versão na trilha de auditoria.");
    }
  }

  const dispositivos: Record<string, Dispositivo> = resultado?.citados ?? {};
  const todasRevisadas = resultado ? art.secoes.every((s) => revisadas[s.id]) : false;
  const orgao = dados.orgao ?? "";
  const modeloPge = MODELO_PGE_POR_ARTEFATO[tipo];

  async function baixarWordPge() {
    if (!resultado || !modeloPge) return;
    setExportando(true);
    setErro(null);
    try {
      const blob = await exportarParaDocx({ modelo: modeloPge, resultado, dados, orgao });
      baixar(`${art.sigla}.docx`, blob, MIME_DOCX);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setExportando(false);
    }
  }

  return (
    <div>
      <header className="mb-4.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-bold">
            {art.sigla}: {art.nome}{" "}
            {resultado && (
              <span className="ml-1 align-middle rounded-full bg-alerta px-2 py-0.5 text-[11px] font-semibold text-alerta-borda">
                {todasRevisadas ? "revisado" : "rascunho"}
              </span>
            )}
          </h1>
          <div className="text-[13px] text-mudo">
            Gerado com IA e citação conferida · edição por seção, versionamento SHA-256 e revisão humana obrigatória
          </div>
        </div>
        {versoesExistentes.length > 0 && (
          <button
            type="button"
            onClick={carregarUltimaVersao}
            className="no-print rounded-lg border border-linha bg-white px-3.5 py-2 text-xs font-semibold hover:border-rio"
          >
            Carregar {art.sigla} v{versoesExistentes[0].versao} do processo
          </button>
        )}
      </header>

      <div className="grid gap-3.5 lg:grid-cols-[360px_1fr]">
        <aside className="no-print space-y-3.5">
          <div className="rounded-xl border border-linha bg-white p-4 space-y-3">
            {ws && (
              <label className="block text-sm font-medium">
                Processo vinculado
                <select
                  value={processoAtivoId}
                  onChange={(e) => definirProcessoAtivo(e.target.value)}
                  className="mt-1 w-full rounded-md border border-linha px-2 py-1.5 text-xs"
                >
                  {ws.processos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.numero} — {p.objeto.slice(0, 34)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block text-sm font-medium">
              Artefato
              <select
                value={tipo}
                onChange={(e) => {
                  setTipo(e.target.value as TipoArtefato);
                  setResultado(null);
                  setVersaoSalvaId(null);
                }}
                className="mt-1 w-full rounded-md border border-linha px-2 py-1.5"
              >
                {artefatos.map((a) => (
                  <option key={a.tipo} value={a.tipo}>
                    {a.sigla}: {a.nome}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-xs text-mudo">{art.descricao}</p>
            <label className="block text-sm font-medium">
              Modelo de IA
              <select value={modelo} onChange={(e) => setModelo(e.target.value)} className="mt-1 w-full rounded-md border border-linha px-2 py-1.5">
                {modelos.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-xl border border-linha bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Dados do processo</span>
              <button
                type="button"
                className="text-xs text-rio underline"
                onClick={() => setDados(Object.fromEntries(campos.map((c) => [c.id, c.exemplo])))}
              >
                Preencher exemplo
              </button>
            </div>
            {campos.map((c) => (
              <label key={c.id} className="block text-xs font-medium text-tinta-2">
                {c.rotulo}
                <textarea
                  rows={c.id === "necessidade" || c.id === "contexto" ? 3 : 2}
                  value={dados[c.id] ?? ""}
                  placeholder={c.exemplo}
                  onChange={(e) => setDados({ ...dados, [c.id]: e.target.value })}
                  className="mt-1 w-full rounded-md border border-linha px-2 py-1.5 text-sm font-normal"
                />
              </label>
            ))}
            <p className="text-xs text-mudo">Não informe dados pessoais. Tudo o que você preencher pode ser citado como fonte no documento.</p>
            <button
              type="button"
              disabled={!podeEditar || carregando || !(dados.objeto ?? "").trim()}
              onClick={gerar}
              className="w-full rounded-md bg-rio py-2.5 font-semibold text-white hover:bg-rio-escuro disabled:opacity-40"
            >
              {carregando ? "Gerando… (até 1 minuto)" : `Gerar ${art.sigla} com IA`}
            </button>
            {!podeEditar && <p className="text-xs text-alerta-borda">Seu perfil atual ({ws?.perfil}) é somente leitura.</p>}
            {!(dados.objeto ?? "").trim() && <p className="text-xs text-mudo">Informe pelo menos o objeto.</p>}
          </div>

          {resultado && (
            <div className="rounded-xl border border-linha bg-white p-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold">Checklist{tipo === "etp" ? " do art. 18, § 1º" : ""}</h3>
                <button
                  type="button"
                  onClick={() => setRevisadas(Object.fromEntries(art.secoes.map((s) => [s.id, true])))}
                  className="text-[11px] text-rio underline"
                >
                  Marcar todas
                </button>
              </div>
              <ul className="space-y-1 text-[13px]">
                {art.secoes.map((s) => {
                  const sec = resultado.secoes.find((x) => x.id === s.id);
                  const vazia = (sec?.paragrafos.length ?? 0) === 0;
                  const semFonte = sec?.paragrafos.some((p) => p.status === "sem_fonte");
                  return (
                    <li key={s.id} className="flex gap-2">
                      <span>{revisadas[s.id] ? "✅" : vazia || semFonte ? "⚠️" : "○"}</span>
                      <span className="flex-1">{s.titulo}</span>
                      {vazia && <span className="text-[11px] text-mudo">vazia</span>}
                      {!vazia && semFonte && <span className="text-[11px] text-mudo">sem fonte</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </aside>

        <section className="min-w-0">
          {erro && (
            <div className="mb-3 rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-800">
              {erro}
              {versoesExistentes.length > 0 && (
                <button type="button" onClick={carregarUltimaVersao} className="ml-2 font-semibold underline">
                  Carregar versão salva do processo
                </button>
              )}
            </div>
          )}
          {avisoSalvo && (
            <div className="no-print mb-3 flex items-center justify-between rounded-md border border-[#b5e1f1] bg-rio-claro px-4 py-2.5 text-xs font-medium text-rio-escuro">
              <span>{avisoSalvo}</span>
              <Link href="/auditoria" className="underline">Ver na trilha / diff →</Link>
            </div>
          )}
          {!resultado && !erro && (
            <div className="rounded-xl border border-dashed border-linha bg-white p-10 text-center text-mudo space-y-2">
              <div>{carregando ? "A IA está redigindo e verificando as citações…" : `Preencha os dados e gere o ${art.nome}.`}</div>
              {versoesExistentes.length > 0 && !carregando && (
                <button type="button" onClick={carregarUltimaVersao} className="text-xs font-semibold text-rio underline">
                  Ou abra {art.sigla} v{versoesExistentes[0].versao} já salvo neste processo
                </button>
              )}
            </div>
          )}
          {resultado && (
            <div className="space-y-4">
              <div className="rounded-xl border border-linha bg-white p-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <span><b>{resultado.relatorio.coberturaPercentual}%</b> dos parágrafos com fonte</span>
                <span className={resultado.relatorio.semFonte ? "text-alerta-borda" : ""}><b>{resultado.relatorio.semFonte}</b> sem fonte</span>
                <span><b>{resultado.relatorio.citacoesDescartadas}</b> citações inválidas descartadas</span>
                <span className="text-mudo">Modelo: {resultado.registro.modelo}</span>
                <span className="text-mudo font-mono text-xs break-all">SHA-256 {resultado.hash.slice(0, 16)}…</span>
              </div>

              <article className="rounded-xl border border-linha bg-white px-7 py-6 space-y-6 font-serif text-[15px] leading-relaxed">
                <header className="font-sans">
                  <h2 className="text-lg font-bold">{art.nome}</h2>
                  {orgao && <p className="text-sm text-tinta-2">{orgao}</p>}
                  <p className="mt-1 text-xs text-mudo">Gerado com IA. Revise e edite cada seção antes de exportar ou aprovar.</p>
                </header>
                {art.secoes.map((s) => {
                  const sec = resultado.secoes.find((x) => x.id === s.id);
                  const emEdicao = editandoSecao === s.id;
                  return (
                    <div key={s.id} className="border-t border-linha pt-4">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-sans text-[13px] font-semibold uppercase tracking-wide text-tinta-2">
                          {s.titulo}
                          {s.obrigatoria && tipo === "etp" && (
                            <span className="ml-2 align-middle rounded bg-rio-claro px-1.5 py-0.5 text-[10px] font-medium text-rio-escuro">
                              obrigatório (§ 2º)
                            </span>
                          )}
                        </h3>
                        <div className="no-print flex shrink-0 items-center gap-3 font-sans text-xs text-tinta-2">
                          {podeEditar && !emEdicao && (
                            <button type="button" onClick={() => iniciarEdicao(s.id)} className="text-rio hover:underline">
                              Editar
                            </button>
                          )}
                          <label className="flex items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={!!revisadas[s.id]}
                              onChange={(e) => setRevisadas({ ...revisadas, [s.id]: e.target.checked })}
                            />
                            Revisado
                          </label>
                        </div>
                      </div>

                      {emEdicao ? (
                        <div className="no-print mt-2 space-y-2 font-sans">
                          <textarea
                            rows={5}
                            value={textoEdicao}
                            onChange={(e) => setTextoEdicao(e.target.value)}
                            className="w-full rounded-md border border-rio px-3 py-2 text-sm"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => salvarEdicaoSecao(s.id)}
                              className="rounded bg-rio px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              Salvar seção e gerar nova versão
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditandoSecao(null)}
                              className="rounded border border-linha px-3 py-1.5 text-xs"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {(sec?.paragrafos.length ?? 0) === 0 && (
                            <p className="mt-2 text-sm text-alerta-borda">A IA não redigiu esta seção. Clique em Editar para preencher.</p>
                          )}
                          {sec?.paragrafos.map((p, i) => (
                            <Paragrafo
                              key={i}
                              p={p}
                              dispositivos={dispositivos}
                              fatos={resultado.fatos}
                              aberta={fonteAberta}
                              abrir={setFonteAberta}
                            />
                          ))}
                        </>
                      )}
                    </div>
                  );
                })}
                {resultado.pendencias.length > 0 && (
                  <div className="rounded-md bg-alerta border border-alerta-borda p-4 text-sm">
                    <div className="font-medium">Pendências para o servidor completar</div>
                    <ul className="mt-2 list-disc pl-5 space-y-1">
                      {resultado.pendencias.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>

              <div className="no-print flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!todasRevisadas || !modeloPge || exportando}
                  onClick={baixarWordPge}
                  className="rounded-lg bg-rio px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
                >
                  {exportando ? "Exportando .docx…" : "Exportar para Word (.docx)"}
                </button>
                <button
                  type="button"
                  disabled={!todasRevisadas}
                  onClick={() => baixar(`${art.sigla}.md`, paraMarkdown(art, resultado, orgao, dispositivos), "text/markdown")}
                  className="rounded-md border border-linha bg-white px-4 py-2 text-sm disabled:opacity-40"
                >
                  Exportar Markdown
                </button>
                <button
                  type="button"
                  disabled={!todasRevisadas}
                  onClick={() => window.print()}
                  className="rounded-md border border-linha bg-white px-4 py-2 text-sm disabled:opacity-40"
                >
                  Imprimir / Salvar PDF
                </button>
                <button
                  type="button"
                  disabled={!todasRevisadas || !podeAssinar}
                  onClick={registrarAssinatura}
                  className="rounded-lg bg-marinho px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
                >
                  Registrar aprovação (SHA-256)
                </button>
                {!todasRevisadas && <span className="text-xs text-mudo">Marque todas as seções como revisadas para exportar ou aprovar.</span>}
                {todasRevisadas && !modeloPge && (
                  <span className="text-xs text-mudo">Modelo .docx da PGE disponível para DFD, ETP, Riscos e TR.</span>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Paragrafo({
  p,
  dispositivos,
  fatos,
  aberta,
  abrir,
}: {
  p: ParagrafoVerificado;
  dispositivos: Record<string, Dispositivo>;
  fatos: ResultadoGeracao["fatos"];
  aberta: string | null;
  abrir: (id: string | null) => void;
}) {
  const semFonte = p.status === "sem_fonte";
  return (
    <div className={`mt-2 rounded-md ${semFonte ? "bg-alerta border-b-2 border-dashed border-alerta-borda px-3 py-2" : ""}`}>
      <p>{p.texto}</p>
      <div className="mt-1 flex flex-wrap gap-1.5 font-sans">
        {semFonte && <span className="text-[11px] font-medium text-alerta-borda">Sem fonte verificada: revisar ou remover</span>}
        {p.fontes.map((f) => {
          const lei = f.startsWith("L14133.");
          const rotulo = lei ? dispositivos[f]?.rotulo.replace("Lei 14.133/2021, ", "") : fatos.find((x) => x.id === f)?.rotulo;
          const chave = `${f}`;
          return (
            <span key={f} className="relative">
              <button
                type="button"
                onClick={() => abrir(aberta === chave ? null : chave)}
                className={`rounded-[5px] px-1.5 py-px text-[11px] ${lei ? "bg-rio-claro text-rio-escuro" : "bg-[#e8efff] text-[#1d4ed8]"}`}
              >
                {lei ? `Lei 14.133, ${rotulo ?? f.replace("L14133.", "")}` : `Informado: ${rotulo}`}
              </button>
              {aberta === chave && (
                <span className="absolute left-0 top-6 z-10 block w-80 rounded-md border border-linha bg-white p-3 text-xs text-tinta-2 shadow-lg">
                  {lei ? (
                    <>
                      <b className="block">{dispositivos[f]?.rotulo ?? f}</b>
                      <span className="mt-1 block">{dispositivos[f]?.texto ? `“${dispositivos[f]?.texto}”` : "Consulte a aba Base legal."}</span>
                      {dispositivos[f]?.observacao && <span className="mt-1 block text-alerta-borda">{dispositivos[f]?.observacao}</span>}
                      {dispositivos[f]?.url && (
                        <a className="mt-2 block text-rio underline" href={dispositivos[f]?.url} target="_blank" rel="noreferrer">
                          Abrir no Planalto
                        </a>
                      )}
                    </>
                  ) : (
                    <>
                      <b className="block">Dado informado: {rotulo}</b>
                      <span className="mt-1 block">{fatos.find((x) => x.id === f)?.valor}</span>
                    </>
                  )}
                </span>
              )}
            </span>
          );
        })}
        {p.descartadas.length > 0 && <span className="text-[11px] text-red-700">Citação descartada: {p.descartadas.join(", ")}</span>}
      </div>
    </div>
  );
}

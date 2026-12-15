"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Artefato, TipoArtefato } from "@/lib/artefatos";
import type { Dispositivo } from "@/lib/corpus";
import type { ResultadoGeracao } from "@/lib/gerar";
import type { ParagrafoVerificado } from "@/lib/citacoes";
import { baixar, paraMarkdown, paraWord } from "./exportar";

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
  const inicial = (params.get("tipo") as TipoArtefato) || "etp";
  const [tipo, setTipo] = useState<TipoArtefato>(artefatos.some((a) => a.tipo === inicial) ? inicial : "etp");
  const [modelo, setModelo] = useState(modelos[0].id);
  const [dados, setDados] = useState<Record<string, string>>({});
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoGeracao | null>(null);
  const [revisadas, setRevisadas] = useState<Record<string, boolean>>({});
  const [fonteAberta, setFonteAberta] = useState<string | null>(null);

  const art = useMemo(() => artefatos.find((a) => a.tipo === tipo)!, [artefatos, tipo]);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE_RASCUNHO);
      if (salvo) setDados(JSON.parse(salvo));
    } catch {}
  }, []);
  useEffect(() => {
    localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(dados));
  }, [dados]);

  async function gerar() {
    setCarregando(true);
    setErro(null);
    setResultado(null);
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
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setCarregando(false);
    }
  }

  const dispositivos: Record<string, Dispositivo> = resultado?.citados ?? {};
  const todasRevisadas = resultado ? art.secoes.every((s) => revisadas[s.id]) : false;
  const orgao = dados.orgao ?? "";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 grid gap-6 lg:grid-cols-[380px_1fr]">
      <aside className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
          <label className="block text-sm font-medium">
            Artefato
            <select value={tipo} onChange={(e) => { setTipo(e.target.value as TipoArtefato); setResultado(null); }} className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5">
              {artefatos.map((a) => (
                <option key={a.tipo} value={a.tipo}>{a.sigla}: {a.nome}</option>
              ))}
            </select>
          </label>
          <p className="text-xs text-slate-500">{art.descricao}</p>
          <label className="block text-sm font-medium">
            Modelo de IA
            <select value={modelo} onChange={(e) => setModelo(e.target.value)} className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5">
              {modelos.map((m) => (
                <option key={m.id} value={m.id}>{m.nome}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Dados do processo</span>
            <button type="button" className="text-xs text-rio underline" onClick={() => setDados(Object.fromEntries(campos.map((c) => [c.id, c.exemplo])))}>
              Preencher exemplo
            </button>
          </div>
          {campos.map((c) => (
            <label key={c.id} className="block text-xs font-medium text-slate-700">
              {c.rotulo}
              <textarea
                rows={c.id === "necessidade" || c.id === "contexto" ? 3 : 2}
                value={dados[c.id] ?? ""}
                placeholder={c.exemplo}
                onChange={(e) => setDados({ ...dados, [c.id]: e.target.value })}
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm font-normal"
              />
            </label>
          ))}
          <p className="text-xs text-slate-500">Não informe dados pessoais. Tudo o que você preencher pode ser citado como fonte no documento.</p>
          <button
            type="button"
            disabled={carregando || !(dados.objeto ?? "").trim()}
            onClick={gerar}
            className="w-full rounded-md bg-marinho py-2.5 font-medium text-white disabled:opacity-40"
          >
            {carregando ? "Gerando… (até 1 minuto)" : `Gerar ${art.sigla}`}
          </button>
          {!(dados.objeto ?? "").trim() && <p className="text-xs text-slate-500">Informe pelo menos o objeto.</p>}
        </div>
      </aside>

      <section className="min-w-0">
        {erro && <div className="rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-800">{erro}</div>}
        {!resultado && !erro && (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
            {carregando ? "A IA está redigindo e verificando as citações…" : `Preencha os dados e gere o ${art.nome}.`}
          </div>
        )}
        {resultado && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <span><b>{resultado.relatorio.coberturaPercentual}%</b> dos parágrafos com fonte</span>
              <span className={resultado.relatorio.semFonte ? "text-amber-700" : ""}><b>{resultado.relatorio.semFonte}</b> sem fonte</span>
              <span><b>{resultado.relatorio.citacoesDescartadas}</b> citações inválidas descartadas</span>
              <span className="text-slate-500">Modelo: {resultado.registro.modelo}</span>
              <span className="text-slate-500 font-mono text-xs break-all">SHA-256 {resultado.hash.slice(0, 16)}…</span>
            </div>

            <article className="rounded-lg border border-slate-200 bg-white p-6 space-y-6">
              <header>
                <h1 className="text-xl font-semibold">{art.nome}</h1>
                {orgao && <p className="text-sm text-slate-600">{orgao}</p>}
                <p className="mt-1 text-xs text-slate-500">Gerado com IA. Revise cada seção antes de exportar.</p>
              </header>
              {art.secoes.map((s) => {
                const sec = resultado.secoes.find((x) => x.id === s.id);
                return (
                  <div key={s.id} className="border-t border-slate-100 pt-4">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-semibold">
                        {s.titulo}
                        {s.obrigatoria && tipo === "etp" && <span className="ml-2 align-middle rounded bg-rio-claro px-1.5 py-0.5 text-[10px] font-medium text-rio">obrigatório (§ 2º)</span>}
                      </h2>
                      <label className="flex shrink-0 items-center gap-1.5 text-xs text-slate-600">
                        <input type="checkbox" checked={!!revisadas[s.id]} onChange={(e) => setRevisadas({ ...revisadas, [s.id]: e.target.checked })} />
                        Revisado
                      </label>
                    </div>
                    {(sec?.paragrafos.length ?? 0) === 0 && <p className="mt-2 text-sm text-amber-700">A IA não redigiu esta seção. Complete manualmente.</p>}
                    {sec?.paragrafos.map((p, i) => (
                      <Paragrafo key={i} p={p} dispositivos={dispositivos} fatos={resultado.fatos} aberta={fonteAberta} abrir={setFonteAberta} />
                    ))}
                  </div>
                );
              })}
              {resultado.pendencias.length > 0 && (
                <div className="rounded-md bg-alerta border border-alerta-borda p-4 text-sm">
                  <div className="font-medium">Pendências para o servidor completar</div>
                  <ul className="mt-2 list-disc pl-5 space-y-1">{resultado.pendencias.map((p, i) => <li key={i}>{p}</li>)}</ul>
                </div>
              )}
            </article>

            <div className="flex flex-wrap items-center gap-3">
              <button
                disabled={!todasRevisadas}
                onClick={() => baixar(`${art.sigla}.doc`, paraWord(art, resultado, orgao, dispositivos), "application/msword")}
                className="rounded-md bg-marinho px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
              >
                Exportar para Word
              </button>
              <button
                disabled={!todasRevisadas}
                onClick={() => baixar(`${art.sigla}.md`, paraMarkdown(art, resultado, orgao, dispositivos), "text/markdown")}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm disabled:opacity-40"
              >
                Exportar Markdown
              </button>
              {!todasRevisadas && <span className="text-xs text-slate-500">Marque todas as seções como revisadas para exportar.</span>}
            </div>
          </div>
        )}
      </section>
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
    <div className={`mt-2 rounded-md text-sm leading-relaxed ${semFonte ? "bg-alerta border-l-4 border-alerta-borda px-3 py-2" : ""}`}>
      <p>{p.texto}</p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {semFonte && <span className="text-[11px] font-medium text-amber-800">Sem fonte verificada: revisar ou remover</span>}
        {p.fontes.map((f) => {
          const lei = f.startsWith("L14133.");
          const rotulo = lei ? dispositivos[f]?.rotulo.replace("Lei 14.133/2021, ", "") : fatos.find((x) => x.id === f)?.rotulo;
          const chave = `${f}`;
          return (
            <span key={f} className="relative">
              <button
                type="button"
                onClick={() => abrir(aberta === chave ? null : chave)}
                className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${lei ? "bg-rio-claro text-rio" : "bg-slate-100 text-slate-600"}`}
              >
                {lei ? `Lei 14.133, ${rotulo}` : `Informado: ${rotulo}`}
              </button>
              {aberta === chave && (
                <span className="absolute left-0 top-6 z-10 block w-80 rounded-md border border-slate-200 bg-white p-3 text-xs text-slate-700 shadow-lg">
                  {lei ? (
                    <>
                      <b className="block">{dispositivos[f]?.rotulo}</b>
                      <span className="mt-1 block">“{dispositivos[f]?.texto}”</span>
                      {dispositivos[f]?.observacao && <span className="mt-1 block text-amber-700">{dispositivos[f]?.observacao}</span>}
                      <a className="mt-2 block text-rio underline" href={dispositivos[f]?.url} target="_blank" rel="noreferrer">Abrir no Planalto</a>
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

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ModeloPge, ModeloPgeId } from "@/lib/pge/modelos";
import type { Ficha, Pedido } from "@/lib/pge/ia";
import { cadastroIncompleto, type Cadastro } from "@/lib/pge/cadastro";
import { lerCadastro } from "@/lib/pge/local";

const CHAVE = "contrata:nova";

const MODALIDADE: Record<Ficha["modalidade"], string> = {
  pregao_eletronico: "Pregão eletrônico",
  dispensa_valor: "Dispensa em razão do valor (art. 75, II)",
  dispensa_outra: "Dispensa de licitação (art. 75)",
  inexigibilidade: "Inexigibilidade (art. 74)",
  concorrencia: "Concorrência",
};

type Gerado = { modelo: ModeloPgeId; url: string; nome: string; pendencias: string[] };

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function Nova({ modelos }: { modelos: ModeloPge[] }) {
  const params = useSearchParams();
  const [pedido, setPedido] = useState<Pedido>({ objeto: "", quantidade: "", valorUnitario: "", observacoes: "" });
  const [modelo, setModelo] = useState<ModeloPgeId>((params.get("doc") as ModeloPgeId) || "tr-bens");
  const [cadastro, setCadastro] = useState<Cadastro>({});
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [fichaDe, setFichaDe] = useState("");
  const [etapa, setEtapa] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [gerados, setGerados] = useState<Gerado[]>([]);
  const [mais, setMais] = useState(false);

  useEffect(() => {
    setCadastro(lerCadastro());
    try {
      const s = JSON.parse(localStorage.getItem(CHAVE) ?? "null");
      if (s?.pedido) setPedido(s.pedido);
      if (s?.ficha) {
        setFicha(s.ficha);
        setFichaDe(s.fichaDe ?? "");
      }
    } catch {}
  }, []);
  useEffect(() => {
    localStorage.setItem(CHAVE, JSON.stringify({ pedido, ficha, fichaDe }));
  }, [pedido, ficha, fichaDe]);

  const chavePedido = JSON.stringify(pedido);
  const faltando = cadastroIncompleto(cadastro);
  const pronto = pedido.objeto.trim().length >= 3 && pedido.quantidade.trim().length > 0;

  async function obterFicha(): Promise<Ficha> {
    if (ficha && fichaDe === chavePedido) return ficha;
    setEtapa("1 de 2 · Planejando: justificativa, forma de contratação, valores e riscos…");
    const r = await fetch("/api/ficha", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pedido, cadastro }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.erro ?? "Falha ao planejar a contratação.");
    setFicha(j.ficha);
    setFichaDe(chavePedido);
    return j.ficha;
  }

  async function gerar(qual: ModeloPgeId = modelo) {
    setErro(null);
    try {
      const f = await obterFicha();
      const m = modelos.find((x) => x.id === qual)!;
      setEtapa(`2 de 2 · Preenchendo o modelo da PGE: ${m.nome}…`);
      const r = await fetch("/api/documento", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ modelo: qual, ficha: f, cadastro }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.erro ?? "Falha ao gerar o documento.");
      }
      const blob = await r.blob();
      const nome = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") ?? "")?.[1] ?? `${m.sigla}.docx`;
      let pendencias: string[] = [];
      try {
        pendencias = JSON.parse(decodeURIComponent(r.headers.get("x-pendencias") ?? "%5B%5D"));
      } catch {}
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nome;
      a.click();
      setGerados((g) => [{ modelo: qual, url, nome, pendencias }, ...g.filter((x) => x.modelo !== qual)]);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setEtapa(null);
    }
  }

  function editarFicha(parcial: Partial<Ficha>) {
    if (ficha) setFicha({ ...ficha, ...parcial });
  }

  const total = ficha?.itens.reduce((s, i) => s + (i.valorUnitario ?? 0) * i.quantidade, 0) ?? 0;

  return (
    <div className="max-w-5xl">
      <header className="mb-4.5">
        <h1 className="text-[21px] font-bold">Nova contratação</h1>
        <p className="text-[13px] text-mudo">Diga o que precisa comprar e quanto. A IA escreve o documento inteiro no modelo oficial da PGE-PA.</p>
      </header>

      {faltando.length > 0 && (
        <div className="mb-3.5 rounded-xl border border-alerta-borda/30 bg-alerta p-3.5 text-sm text-alerta-borda">
          Falta completar o <Link href="/cadastro" className="font-semibold underline">cadastro do órgão</Link> ({faltando.join(", ")}). Sem ele, esses dados saem como [A COMPLETAR] no documento.
        </div>
      )}

      <div className="rounded-xl border border-linha bg-white p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-[1fr_220px]">
          <label className="block text-sm font-medium">
            O que você quer contratar?
            <input
              value={pedido.objeto}
              onChange={(e) => setPedido({ ...pedido, objeto: e.target.value })}
              placeholder="Ex.: aquisição de água mineral em garrafão de 20 litros"
              className="mt-1 w-full rounded-md border border-linha px-3 py-2.5 text-[15px] font-normal"
            />
          </label>
          <label className="block text-sm font-medium">
            Quantidade
            <input
              value={pedido.quantidade}
              onChange={(e) => setPedido({ ...pedido, quantidade: e.target.value })}
              placeholder="Ex.: 20 garrafões por mês, 12 meses"
              className="mt-1 w-full rounded-md border border-linha px-3 py-2.5 text-[15px] font-normal"
            />
          </label>
        </div>

        <button type="button" className="text-xs text-rio underline" onClick={() => setMais(!mais)}>
          {mais ? "Esconder detalhes opcionais" : "+ Detalhes opcionais (valor, observações)"}
        </button>
        {mais && (
          <div className="grid gap-3 md:grid-cols-[220px_1fr]">
            <label className="block text-xs font-medium text-tinta-2">
              Valor unitário, se já souber
              <input value={pedido.valorUnitario ?? ""} onChange={(e) => setPedido({ ...pedido, valorUnitario: e.target.value })} placeholder="Ex.: R$ 18,00" className="mt-1 w-full rounded-md border border-linha px-2 py-1.5 text-sm font-normal" />
            </label>
            <label className="block text-xs font-medium text-tinta-2">
              Observações (para quem é, urgência, contrato anterior…)
              <input value={pedido.observacoes ?? ""} onChange={(e) => setPedido({ ...pedido, observacoes: e.target.value })} placeholder="Ex.: consumo dos servidores e visitantes da sede; contrato atual vence em março" className="mt-1 w-full rounded-md border border-linha px-2 py-1.5 text-sm font-normal" />
            </label>
          </div>
        )}

        <div>
          <div className="mb-1.5 text-sm font-medium">Qual documento?</div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {modelos.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setModelo(m.id)}
                className={`rounded-lg border p-2.5 text-left ${modelo === m.id ? "border-rio bg-rio-claro" : "border-linha hover:border-rio"}`}
              >
                <div className="text-[11px] font-semibold text-rio-escuro">{m.sigla}</div>
                <div className="text-[13px] font-semibold leading-tight">{m.nome.replace(/^Termo de Referência: /, "TR: ")}</div>
                <div className="mt-0.5 text-[11px] text-mudo leading-snug">{m.descricao}</div>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={!pronto || !!etapa}
          onClick={() => gerar()}
          className="w-full rounded-md bg-rio py-3 text-[15px] font-semibold text-white hover:bg-rio-escuro disabled:opacity-40"
        >
          {etapa ?? "Gerar documento completo (.docx)"}
        </button>
        {etapa && <p className="text-center text-xs text-mudo">Leva cerca de 30 segundos a 1 minuto por documento.</p>}
        {erro && <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800">{erro}</div>}
      </div>

      {gerados.length > 0 && (
        <div className="mt-3.5 rounded-xl border border-linha bg-white p-4">
          <h3 className="mb-2 text-sm font-semibold">Documentos gerados</h3>
          <ul className="space-y-2">
            {gerados.map((g) => (
              <li key={g.modelo} className="text-sm">
                <a href={g.url} download={g.nome} className="font-semibold text-rio underline">⬇ {g.nome}</a>
                {g.pendencias.length > 0 && (
                  <ul className="mt-1 list-disc pl-5 text-xs text-alerta-borda">
                    {g.pendencias.map((p, i) => <li key={i}>{p}</li>)}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-mudo">Os trechos que a IA não pôde completar aparecem marcados em amarelo no Word como [A COMPLETAR].</p>
        </div>
      )}

      {ficha && (
        <div className="mt-3.5 rounded-xl border border-linha bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">Ficha da contratação</h3>
              <p className="text-xs text-mudo">É a base de todos os documentos. Ajuste o que quiser antes de gerar os próximos.</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {modelos.filter((m) => ["dfd", "etp", "riscos", "tr-bens"].includes(m.id)).map((m) => (
                <button key={m.id} type="button" disabled={!!etapa} onClick={() => gerar(m.id)} className="rounded-full border border-rio px-2.5 py-1 text-xs font-semibold text-rio hover:bg-rio-claro disabled:opacity-40">
                  Gerar {m.sigla === "TR" ? "TR" : m.sigla}
                </button>
              ))}
            </div>
          </div>
          <div className="text-[15px] font-semibold">{ficha.objetoResumido}</div>

          <div className="rounded-lg bg-rio-claro p-3">
            <div className="text-xs font-semibold uppercase text-rio-escuro">Forma de contratação sugerida</div>
            <div className="text-[15px] font-bold">{MODALIDADE[ficha.modalidade]}</div>
            <textarea rows={3} value={ficha.fundamentacaoModalidade} onChange={(e) => editarFicha({ fundamentacaoModalidade: e.target.value })} className="mt-1 w-full rounded-md border border-linha bg-white px-2 py-1.5 text-sm" />
          </div>

          <label className="block text-xs font-semibold uppercase text-tinta-2">
            Justificativa da necessidade
            <textarea rows={5} value={ficha.justificativaNecessidade} onChange={(e) => editarFicha({ justificativaNecessidade: e.target.value })} className="mt-1 w-full rounded-md border border-linha px-2 py-1.5 text-sm font-normal normal-case" />
          </label>

          <div>
            <div className="mb-1 text-xs font-semibold uppercase text-tinta-2">Itens e valor estimado</div>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-mudo">
                <tr><th>Descrição</th><th>Und</th><th>Qtd</th><th>Valor unit. (R$)</th><th className="text-right">Total</th></tr>
              </thead>
              <tbody>
                {ficha.itens.map((it, i) => (
                  <tr key={i} className="border-t border-linha align-top">
                    <td className="py-1.5 pr-2">{it.descricao}</td>
                    <td className="py-1.5 pr-2">{it.unidade}</td>
                    <td className="py-1.5 pr-2">{it.quantidade.toLocaleString("pt-BR")}</td>
                    <td className="py-1.5 pr-2">
                      <input
                        type="number"
                        step="0.01"
                        value={it.valorUnitario ?? ""}
                        onChange={(e) => {
                          const itens = [...ficha.itens];
                          itens[i] = { ...it, valorUnitario: e.target.value === "" ? null : Number(e.target.value) };
                          editarFicha({ itens, origemValor: "informado" });
                        }}
                        className="w-28 rounded border border-linha px-1.5 py-0.5"
                      />
                    </td>
                    <td className="py-1.5 text-right">{it.valorUnitario != null ? moeda(it.valorUnitario * it.quantidade) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-1 text-right text-sm font-semibold">Total estimado: {total ? moeda(total) : "a definir"}</div>
            {ficha.origemValor === "estimativa_ia" && <p className="mt-1 text-xs text-alerta-borda">Valor estimado pela IA: confirme com pesquisa de preços (art. 23) antes de publicar.</p>}
          </div>

          {ficha.pendencias.length > 0 && (
            <div>
              <div className="mb-1 text-xs font-semibold uppercase text-alerta-borda">Para conferir</div>
              <ul className="list-disc pl-5 text-sm text-tinta-2">
                {ficha.pendencias.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

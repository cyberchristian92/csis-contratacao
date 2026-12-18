import type { Artefato, TipoArtefato } from "@/lib/artefatos";
import type { Dispositivo } from "@/lib/corpus";
import type { ResultadoGeracao } from "@/lib/gerar";
import type { ModeloPge } from "@/lib/modelos-pge-tipos";
import { modeloPgeParaTipoContratacao, type TipoContratacao } from "@/lib/tr-escolha";

export const MIME_DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export const MODELO_PGE_POR_ARTEFATO: Partial<Record<TipoArtefato, ModeloPge>> = {
  dfd: "documento-de-formalizacao-da-demanda",
  etp: "estudo-tecnico-preliminar",
  riscos: "analise-de-riscos",
  tr: "termo-de-referencia-bens",
};

export function obterModeloPge(tipo: TipoArtefato, tipoContratacao?: TipoContratacao): ModeloPge | undefined {
  if (tipo === "tr") return modeloPgeParaTipoContratacao(tipoContratacao);
  return MODELO_PGE_POR_ARTEFATO[tipo];
}

export type MetadadosExportacaoDocx = {
  numeroDocumento?: string;
  pae?: string;
  memorando?: string;
  orgao?: string;
  unidadeCompras?: string;
  cidadeData?: string;
  servidor?: string;
  cargoMatricula?: string;
  assinatura?: string;
};

function rotuloFonte(id: string, dispositivos: Record<string, Dispositivo>, fatos: ResultadoGeracao["fatos"]) {
  if (id.startsWith("L14133.")) return dispositivos[id]?.rotulo ?? id;
  return `Informado: ${fatos.find((f) => f.id === id)?.rotulo ?? id}`;
}

export function paraMarkdown(art: Artefato, r: ResultadoGeracao, orgao: string, dispositivos: Record<string, Dispositivo>) {
  const linhas: string[] = [`# ${art.nome}`, "", orgao ? `**Órgão:** ${orgao}` : "", ""];
  for (const s of art.secoes) {
    const sec = r.secoes.find((x) => x.id === s.id);
    linhas.push(`## ${s.titulo}`, "");
    for (const p of sec?.paragrafos ?? []) {
      const refs = p.fontes.map((f) => rotuloFonte(f, dispositivos, r.fatos)).join("; ");
      linhas.push(p.texto + (refs ? ` _(Fonte: ${refs})_` : " _(SEM FONTE: revisar)_"), "");
    }
  }
  if (r.pendencias.length) linhas.push("## Pendências", "", ...r.pendencias.map((p) => `- ${p}`), "");
  linhas.push("---", `Gerado com IA (${r.registro.modelo}) em ${new Date(r.registro.geradoEm).toLocaleString("pt-BR")} e revisado pelo agente responsável.`, `SHA-256: ${r.hash}`);
  return linhas.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

export async function exportarParaDocx(params: {
  modelo: string;
  submodelo?: "bens" | "servicos";
  resultado?: ResultadoGeracao;
  dados?: Record<string, string>;
  orgao?: string;
  metadados?: MetadadosExportacaoDocx;
}): Promise<Blob> {
  const orgaoLimpo = params.orgao?.trim();
  const metadadosLimpos = Object.fromEntries(
    Object.entries({
      ...(orgaoLimpo ? { orgao: orgaoLimpo, unidadeCompras: orgaoLimpo } : {}),
      ...(params.metadados ?? {}),
    }).filter(([, v]) => typeof v === "string" && v.trim().length > 0),
  );

  const resposta = await fetch("/api/exportar", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      modelo: params.modelo,
      submodelo: params.submodelo,
      metadados: Object.keys(metadadosLimpos).length > 0 ? metadadosLimpos : undefined,
      dados: params.dados,
      ...(params.resultado
        ? {
            resultado: {
              tipo: params.resultado.tipo,
              secoes: params.resultado.secoes.map((s) => ({
                id: s.id,
                paragrafos: s.paragrafos.map((p) => ({
                  texto: p.texto,
                  fontes: p.fontes,
                })),
              })),
              pendencias: params.resultado.pendencias,
              hash: params.resultado.hash,
              registro: {
                modelo: params.resultado.registro.modelo,
                geradoEm: params.resultado.registro.geradoEm,
              },
            },
          }
        : {}),
    }),
  });

  if (!resposta.ok) {
    const corpo = await resposta.json().catch(() => null);
    throw new Error(corpo?.erro ?? "Falha ao exportar arquivo .docx.");
  }

  return await resposta.blob();
}

export function baixar(nome: string, conteudo: BlobPart | Blob, tipo?: string) {
  const blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo], tipo ? { type: tipo } : undefined);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
}

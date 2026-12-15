import { buscarDispositivo } from "@/lib/corpus";

// Fontes aceitas num parágrafo gerado:
//  - "L14133.<id>": dispositivo literal da Lei 14.133 que está na base;
//  - "INFO.<campo>": dado informado pelo servidor no formulário.
// Qualquer outra coisa é descartada e o parágrafo fica marcado.

export type ParagrafoBruto = { texto: string; fontes: string[] };
export type SecaoBruta = { id: string; paragrafos: ParagrafoBruto[] };

export type StatusFonte = "lei" | "informado" | "misto" | "sem_fonte";

export type ParagrafoVerificado = {
  texto: string;
  fontes: string[];
  descartadas: string[];
  status: StatusFonte;
};

export type SecaoVerificada = { id: string; paragrafos: ParagrafoVerificado[] };

export type Relatorio = {
  totalParagrafos: number;
  semFonte: number;
  citacoesDescartadas: number;
  coberturaPercentual: number;
};

export function verificarParagrafo(p: ParagrafoBruto, infos: Set<string>): ParagrafoVerificado {
  const fontes: string[] = [];
  const descartadas: string[] = [];
  for (const f of [...new Set(p.fontes)]) {
    if (f.startsWith("L14133.") && buscarDispositivo(f)) fontes.push(f);
    else if (f.startsWith("INFO.") && infos.has(f)) fontes.push(f);
    else descartadas.push(f);
  }
  const temLei = fontes.some((f) => f.startsWith("L14133."));
  const temInfo = fontes.some((f) => f.startsWith("INFO."));
  const status: StatusFonte = temLei && temInfo ? "misto" : temLei ? "lei" : temInfo ? "informado" : "sem_fonte";
  return { texto: p.texto.trim(), fontes, descartadas, status };
}

export function verificarDocumento(
  secoes: SecaoBruta[],
  infos: Set<string>,
): { secoes: SecaoVerificada[]; relatorio: Relatorio } {
  const out = secoes.map((s) => ({ id: s.id, paragrafos: s.paragrafos.map((p) => verificarParagrafo(p, infos)) }));
  const todos = out.flatMap((s) => s.paragrafos);
  const semFonte = todos.filter((p) => p.status === "sem_fonte").length;
  const descartadas = todos.reduce((n, p) => n + p.descartadas.length, 0);
  return {
    secoes: out,
    relatorio: {
      totalParagrafos: todos.length,
      semFonte,
      citacoesDescartadas: descartadas,
      coberturaPercentual: todos.length ? Math.round(((todos.length - semFonte) / todos.length) * 100) : 0,
    },
  };
}

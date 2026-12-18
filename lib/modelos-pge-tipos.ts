export const MODELOS_PGE = [
  "analise-de-riscos",
  "documento-de-formalizacao-da-demanda",
  "estudo-tecnico-preliminar",
  "termo-de-referencia-bens",
  "termo-de-referencia-servicos",
  "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra",
  "termo-de-referencia-locacao-de-imoveis",
  "termo-de-referencia-servicos-de-engenharia",
] as const;

export type ModeloPge = (typeof MODELOS_PGE)[number];

export type ModeloPgeTr = Extract<
  ModeloPge,
  | "termo-de-referencia-bens"
  | "termo-de-referencia-servicos"
  | "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra"
  | "termo-de-referencia-locacao-de-imoveis"
  | "termo-de-referencia-servicos-de-engenharia"
>;

export type TipoBloco = "titulo" | "texto_fixo" | "campo" | "tabela";

export interface BlocoModelo {
  tipo: TipoBloco;
  nivel: number;
  texto: string;
  caminho_xml: string;
}

export interface ModeloJson {
  modelo: string;
  arquivoOriginal: string;
  blocos: BlocoModelo[];
}

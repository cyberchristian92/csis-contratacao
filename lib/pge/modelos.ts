// Modelos oficiais da PGE-PA que o sistema sabe preencher.
// Os arquivos ficam em data/modelos-pge/originais e nunca são alterados: cada geração parte de uma cópia.

export type ModeloPgeId =
  | "dfd"
  | "etp"
  | "riscos"
  | "tr-bens"
  | "tr-servicos"
  | "tr-engenharia"
  | "tr-locacao"
  | "tr-mao-de-obra";

export type ModeloPge = {
  id: ModeloPgeId;
  nome: string;
  sigla: string;
  arquivo: string;
  descricao: string;
  // O termo-de-referencia.docx traz dois modelos no mesmo arquivo; "parte" diz qual usar.
  parte?: "bens" | "servicos";
  // Análise de riscos: a matriz é repetida para cada risco identificado.
  repetirTabela?: number;
};

export const MODELOS_PGE: ModeloPge[] = [
  { id: "dfd", sigla: "DFD", nome: "Documento de Formalização da Demanda", arquivo: "documento-de-formalizacao-da-demanda.docx", descricao: "Pedido da área requisitante, com justificativa, quantidade e prazo." },
  { id: "etp", sigla: "ETP", nome: "Estudo Técnico Preliminar", arquivo: "estudo-tecnico-preliminar.docx", descricao: "Necessidade, requisitos, solução, quantidades, estimativa de valor e conclusão." },
  { id: "riscos", sigla: "AR", nome: "Análise de Riscos", arquivo: "analise-de-riscos.docx", descricao: "Matriz com os principais riscos, probabilidade, impacto e ações.", repetirTabela: 5 },
  { id: "tr-bens", sigla: "TR", nome: "Termo de Referência: bens comuns", arquivo: "termo-de-referencia.docx", parte: "bens", descricao: "Compras de materiais e bens comuns (ex.: água, papel, combustível)." },
  { id: "tr-servicos", sigla: "TR", nome: "Termo de Referência: serviços sem mão de obra exclusiva", arquivo: "termo-de-referencia.docx", parte: "servicos", descricao: "Serviços comuns sem dedicação exclusiva e sem prorrogação." },
  { id: "tr-engenharia", sigla: "TR", nome: "Termo de Referência: serviços de engenharia", arquivo: "termo-de-referencia-servicos-de-engenharia.docx", descricao: "Serviços comuns de engenharia e pequenas obras." },
  { id: "tr-locacao", sigla: "TR", nome: "Termo de Referência: locação de imóveis", arquivo: "termo-de-referencia-locacao-de-imoveis.docx", descricao: "Locação de imóvel para uso do órgão." },
  { id: "tr-mao-de-obra", sigla: "TR", nome: "Termo de Referência: dedicação exclusiva de mão de obra", arquivo: "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra.docx", descricao: "Serviços contínuos com postos de trabalho (limpeza, vigilância, recepção)." },
];

export const IDS_MODELOS = MODELOS_PGE.map((m) => m.id) as [ModeloPgeId, ...ModeloPgeId[]];

export function modeloPge(id: string): ModeloPge | undefined {
  return MODELOS_PGE.find((m) => m.id === id);
}

// Limites de dispensa por valor (art. 75, I e II, da Lei 14.133/21), atualizados pelo Decreto 12.807/2025
// e vigentes desde 1º/01/2026. Atualizar aqui quando sair o decreto do ano seguinte.
export const LIMITES_DISPENSA = {
  decreto: "Decreto Federal nº 12.807/2025",
  vigencia: "2026",
  obrasEngenharia: 130_984.2,
  comprasServicos: 65_492.11,
};

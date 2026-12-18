import type { ModeloPgeTr } from "@/lib/modelos-pge-tipos";

export const TIPOS_CONTRATACAO = [
  {
    id: "bens_comuns",
    rotulo: "Bens comuns (aquisição)",
    descricao: "Aquisição de bens comuns (materiais, equipamentos, insumos).",
    modeloPge: "termo-de-referencia-bens",
    arquivoModelo: "termo-de-referencia.docx (Parte 1 — Bens Comuns)",
  },
  {
    id: "servicos_comuns",
    rotulo: "Serviços comuns (sem dedicação exclusiva)",
    descricao: "Serviços comuns sem dedicação exclusiva de mão de obra e sem prorrogação.",
    modeloPge: "termo-de-referencia-servicos",
    arquivoModelo: "termo-de-referencia.docx (Parte 2 — Serviços)",
  },
  {
    id: "locacao_imovel",
    rotulo: "Locação de imóvel",
    descricao: "Locação de imóvel para funcionamento de unidade administrativa.",
    modeloPge: "termo-de-referencia-locacao-de-imoveis",
    arquivoModelo: "termo-de-referencia-locacao-de-imoveis.docx",
  },
  {
    id: "engenharia",
    rotulo: "Serviços de engenharia / obras",
    descricao: "Obras, reformas, construções e serviços técnicos de engenharia.",
    modeloPge: "termo-de-referencia-servicos-de-engenharia",
    arquivoModelo: "termo-de-referencia-servicos-de-engenharia.docx",
  },
  {
    id: "dedicacao_exclusiva",
    rotulo: "Dedicação exclusiva de mão de obra",
    descricao: "Serviços contínuos com alocação exclusiva de postos de trabalho.",
    modeloPge: "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra",
    arquivoModelo: "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra.docx",
  },
] as const satisfies readonly {
  id: string;
  rotulo: string;
  descricao: string;
  modeloPge: ModeloPgeTr;
  arquivoModelo: string;
}[];

export type TipoContratacao = (typeof TIPOS_CONTRATACAO)[number]["id"];

export interface SugestaoTipoContratacao {
  tipo: TipoContratacao;
  modeloPge: ModeloPgeTr;
  rotulo: string;
  confianca: "alta" | "media" | "baixa";
  palavrasEncontradas: string[];
  justificativa: string;
}

const POR_ID = new Map(TIPOS_CONTRATACAO.map((t) => [t.id, t]));

export function obterInfoTipoContratacao(tipo?: TipoContratacao) {
  return POR_ID.get(tipo ?? "bens_comuns") ?? TIPOS_CONTRATACAO[0];
}

export function modeloPgeParaTipoContratacao(tipo?: TipoContratacao): ModeloPgeTr {
  return obterInfoTipoContratacao(tipo).modeloPge;
}

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function buscarTermos(textoNorm: string, termos: readonly string[]): string[] {
  const encontrados: string[] = [];
  for (const termo of termos) {
    const termoNorm = normalizar(termo);
    const escapado = termoNorm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(?:^|[^a-z0-9])${escapado}(?:$|[^a-z0-9])`, "i");
    if (re.test(textoNorm)) encontrados.push(termo);
  }
  return encontrados;
}

const TERMOS_EQUIPAMENTO_LOCACAO = [
  "veiculo",
  "veiculos",
  "carro",
  "carros",
  "impressora",
  "impressoras",
  "equipamento",
  "equipamentos",
  "software",
  "tenda",
  "tendas",
  "palco",
  "gerador",
  "geradores",
  "maquinario",
  "embarcacao",
  "embarcacoes",
];

const TERMOS_IMOVEL = [
  "locacao de imovel",
  "locacao de imoveis",
  "aluguel de imovel",
  "aluguel de sala",
  "imovel",
  "imoveis",
  "predio administrativo",
  "predio comercial",
  "sala comercial",
  "galpao",
  "edificacao para sede",
  "sede administrativa",
  "sede regional",
  "inexigibilidade de locacao",
];

const TERMOS_DEDICACAO_EXCLUSIVA = [
  "dedicacao exclusiva",
  "mao de obra",
  "mao-de-obra",
  "terceirizacao",
  "terceirizado",
  "terceirizados",
  "posto de trabalho",
  "postos de trabalho",
  "vigilancia",
  "vigilante",
  "vigilantes",
  "portaria",
  "porteiro",
  "porteiros",
  "recepcionista",
  "recepcionistas",
  "copeiragem",
  "copeira",
  "limpeza e conservacao",
  "limpeza predial",
  "asseio",
  "zeladoria",
  "ascensorista",
  "brigadista",
  "motorista terceirizado",
];

const TERMOS_ENGENHARIA = [
  "engenharia",
  "obra",
  "obras",
  "reforma",
  "construcao",
  "ampliacao",
  "pavimentacao",
  "drenagem",
  "terraplenagem",
  "manutencao predial",
  "instalacao eletrica",
  "rede eletrica",
  "hidrossanitaria",
  "cobertura",
  "telhado",
  "impermeabilizacao",
  "projeto executivo",
  "sinapi",
  "bdi",
  "crea",
  "cau",
];

const TERMOS_SERVICOS = [
  "servico",
  "servicos",
  "manutencao",
  "suporte tecnico",
  "consultoria",
  "treinamento",
  "capacitacao",
  "transporte",
  "frete",
  "hospedagem",
  "link dedicado",
  "internet",
  "telecomunicacoes",
  "software",
  "saas",
  "licenciamento",
  "impressao grafica",
  "higienizacao",
  "dedetizacao",
  "calibracao",
  "auditoria",
  "seguro",
  "monitoramento",
  "agenciamento",
  "passagens",
  "prestacao de",
];

const TERMOS_BENS = [
  "aquisicao",
  "compra",
  "fornecimento",
  "papel",
  "resma",
  "resmas",
  "equipamento",
  "equipamentos",
  "computador",
  "computadores",
  "notebook",
  "notebooks",
  "impressora",
  "impressoras",
  "mobiliario",
  "cadeira",
  "cadeiras",
  "mesa",
  "veiculo",
  "veiculos",
  "combustivel",
  "oleo diesel",
  "material",
  "materiais",
  "insumo",
  "insumos",
  "medicamento",
  "medicamentos",
  "uniforme",
  "fardamento",
  "alimento",
  "alimentos",
  "ar-condicionado",
];

/**
 * Sugere o tipo de contratação (e respectivo modelo de TR da PGE) a partir das palavras do objeto.
 */
export function sugerirTipoContratacao(objeto: string, contexto?: string): SugestaoTipoContratacao {
  const texto = [objeto, contexto].filter(Boolean).join(" ").trim();
  const norm = normalizar(texto);

  if (!norm) {
    const info = obterInfoTipoContratacao("bens_comuns");
    return {
      tipo: "bens_comuns",
      modeloPge: info.modeloPge,
      rotulo: info.rotulo,
      confianca: "baixa",
      palavrasEncontradas: [],
      justificativa: "Objeto ainda não informado; padrão inicial para bens comuns.",
    };
  }

  const equipLocacao = buscarTermos(norm, TERMOS_EQUIPAMENTO_LOCACAO);
  const imovelMatches = buscarTermos(norm, TERMOS_IMOVEL);
  const locacaoGenerica = buscarTermos(norm, ["locacao", "aluguel", "alugar"]);
  if (imovelMatches.length > 0 || (locacaoGenerica.length > 0 && equipLocacao.length === 0)) {
    const palavras = [...new Set([...imovelMatches, ...locacaoGenerica])];
    const info = obterInfoTipoContratacao("locacao_imovel");
    return {
      tipo: "locacao_imovel",
      modeloPge: info.modeloPge,
      rotulo: info.rotulo,
      confianca: imovelMatches.length > 0 ? "alta" : "media",
      palavrasEncontradas: palavras,
      justificativa: `Identificados termos de locação imobiliária (${palavras.join(", ")}).`,
    };
  }

  const dedMatches = buscarTermos(norm, TERMOS_DEDICACAO_EXCLUSIVA);
  if (dedMatches.length > 0) {
    const info = obterInfoTipoContratacao("dedicacao_exclusiva");
    return {
      tipo: "dedicacao_exclusiva",
      modeloPge: info.modeloPge,
      rotulo: info.rotulo,
      confianca: "alta",
      palavrasEncontradas: dedMatches,
      justificativa: `Identificados termos de dedicação exclusiva de mão de obra (${dedMatches.join(", ")}).`,
    };
  }

  const engMatches = buscarTermos(norm, TERMOS_ENGENHARIA);
  if (engMatches.length > 0) {
    const info = obterInfoTipoContratacao("engenharia");
    return {
      tipo: "engenharia",
      modeloPge: info.modeloPge,
      rotulo: info.rotulo,
      confianca: "alta",
      palavrasEncontradas: engMatches,
      justificativa: `Identificados termos de obras ou serviços de engenharia (${engMatches.join(", ")}).`,
    };
  }

  const servMatches = buscarTermos(norm, [...TERMOS_SERVICOS, ...locacaoGenerica]);
  const bensMatches = buscarTermos(norm, TERMOS_BENS);

  // Quando há menção explícita de prestação ou locação de bem/equipamento, é serviço comum
  if (
    servMatches.length > 0 &&
    (bensMatches.length === 0 ||
      servMatches.includes("servico") ||
      servMatches.includes("servicos") ||
      servMatches.includes("manutencao") ||
      servMatches.includes("prestacao de") ||
      servMatches.includes("locacao") ||
      servMatches.includes("aluguel") ||
      servMatches.includes("alugar"))
  ) {
    const info = obterInfoTipoContratacao("servicos_comuns");
    return {
      tipo: "servicos_comuns",
      modeloPge: info.modeloPge,
      rotulo: info.rotulo,
      confianca: servMatches.length >= 1 ? "alta" : "media",
      palavrasEncontradas: servMatches,
      justificativa: `Identificados termos de prestação de serviços comuns (${servMatches.join(", ")}).`,
    };
  }

  const info = obterInfoTipoContratacao("bens_comuns");
  return {
    tipo: "bens_comuns",
    modeloPge: info.modeloPge,
    rotulo: info.rotulo,
    confianca: bensMatches.length > 0 ? "alta" : "media",
    palavrasEncontradas: bensMatches,
    justificativa:
      bensMatches.length > 0
        ? `Identificados termos de aquisição de bens comuns (${bensMatches.join(", ")}).`
        : "Sem indicação de locação, engenharia ou mão de obra exclusiva; sugerido TR de bens comuns.",
  };
}

// Motor de pesquisa e saneamento estatístico de preços (Lei 14.133/2021, art. 23 e IN SEGES/ME 65/2021).

export type MotivoDescarte =
  | "excessivo"
  | "inexequivel"
  | "item_divergente"
  | "unidade_incompativel"
  | "manual";

export type CotacaoBruta = {
  idCompra?: number | string;
  idCompraItem?: string;
  dataCompra?: string;
  dataResultado?: string;
  codigoItemCatalogo?: number;
  codigoPdm?: string | number;
  nomePdm?: string;
  descricaoItem?: string;
  descricaoDetalhadaItem?: string;
  precoUnitario?: number;
  quantidade?: number;
  siglaUnidadeFornecimento?: string | null;
  nomeUnidadeFornecimento?: string | null;
  siglaUnidadeMedida?: string | null;
  nomeFornecedor?: string;
  niFornecedor?: string;
  marca?: string;
  nomeOrgao?: string;
  nomeUasg?: string;
  estado?: string;
  municipio?: string;
  esfera?: string;
  modalidade?: number;
};

export type Cotacao = {
  id: string;
  fonte: "Compras.gov.br" | "PNCP" | "Fornecedor" | "Manual";
  codigoItem: number | null;
  descricao: string;
  descricaoDetalhada: string;
  orgao: string;
  uf: string;
  municipio: string;
  fornecedor: string;
  marca: string;
  data: string;
  unidade: string;
  quantidadeCompra: number;
  precoUnitario: number;
  situacao: "valida" | "descartada";
  motivoDescarte?: MotivoDescarte;
  observacao?: string;
  idCompraItem?: string;
};

export type ResumoEstatistico = {
  total: number;
  validas: number;
  descartadas: number;
  menorPreco: number;
  maiorPreco: number;
  media: number;
  mediana: number;
  desvioPadrao: number;
  coeficienteVariacao: number; // %
  metodoRecomendado: "mediana" | "media";
  valorReferencia: number;
  valorEstimadoTotal: number;
  quantidadePlanejada: number;
};

export const ROTULOS_DESCARTE: Record<MotivoDescarte, string> = {
  excessivo: "Preço excessivo (acima do intervalo estatístico)",
  inexequivel: "Preço inexequível (muito abaixo do mercado)",
  item_divergente: "Item divergente do CATMAT pesquisado",
  unidade_incompativel: "Unidade de fornecimento incompatível",
  manual: "Descartada manualmente pelo agente",
};

export function normalizarCotacoes(
  registros: CotacaoBruta[],
  codigoEsperado?: number,
): Cotacao[] {
  const lista: Cotacao[] = [];
  const vistos = new Set<string>();

  for (let i = 0; i < registros.length; i++) {
    const r = registros[i];
    const preco = Number(r.precoUnitario);
    if (!Number.isFinite(preco) || preco <= 0) continue;

    const uid = String(r.idCompraItem ?? `${r.idCompra ?? "item"}-${r.codigoItemCatalogo ?? i}-${i}`);
    if (vistos.has(uid)) continue;
    vistos.add(uid);

    const codigo = typeof r.codigoItemCatalogo === "number" ? r.codigoItemCatalogo : null;
    const unidade = (r.nomeUnidadeFornecimento || r.siglaUnidadeFornecimento || r.siglaUnidadeMedida || "UN").trim();
    const divergente = !!(codigoEsperado && codigo && codigo !== codigoEsperado);

    lista.push({
      id: uid,
      fonte: "Compras.gov.br",
      codigoItem: codigo,
      descricao: (r.descricaoItem || "").trim() || "Item sem descrição",
      descricaoDetalhada: (r.descricaoDetalhadaItem || "").trim(),
      orgao: (r.nomeOrgao || r.nomeUasg || "Órgão não informado").trim(),
      uf: (r.estado || "BR").trim(),
      municipio: (r.municipio || "").trim(),
      fornecedor: (r.nomeFornecedor || "Não informado").trim(),
      marca: (r.marca || "").trim(),
      data: (r.dataResultado || r.dataCompra || "").slice(0, 10),
      unidade,
      quantidadeCompra: Number(r.quantidade) || 0,
      precoUnitario: Number(preco.toFixed(4)),
      situacao: divergente ? "descartada" : "valida",
      motivoDescarte: divergente ? "item_divergente" : undefined,
      observacao: divergente
        ? `CATMAT ${codigo} difere do código pesquisado (${codigoEsperado}).`
        : undefined,
      idCompraItem: r.idCompraItem,
    });
  }

  return sanearOutliers(lista);
}

/**
 * Aplica saneamento estatístico automático (Tukey IQR + piso de inexequibilidade)
 * apenas sobre as cotações ainda válidas, preservando descartes manuais/divergentes.
 */
export function sanearOutliers(cotacoes: Cotacao[]): Cotacao[] {
  const validas = cotacoes.filter((c) => c.situacao === "valida").map((c) => c.precoUnitario);
  if (validas.length < 4) return cotacoes;

  const ord = [...validas].sort((a, b) => a - b);
  const q1 = quantil(ord, 0.25);
  const q3 = quantil(ord, 0.75);
  const med = quantil(ord, 0.5);
  const iqr = q3 - q1;

  // Limite superior Tukey clássico (Q3 + 1.5*IQR) ou 2x mediana se IQR for muito estreito.
  const teto = iqr > 0 ? Math.max(q3 + 1.5 * iqr, med * 1.45) : med * 1.45;
  // Piso de inexequibilidade (Q1 - 1.5*IQR ou 50% da mediana).
  const piso = Math.min(Math.max(0, q1 - 1.5 * iqr), med * 0.5);

  return cotacoes.map((c) => {
    if (c.situacao === "descartada") return c;
    if (c.precoUnitario > teto) {
      return {
        ...c,
        situacao: "descartada",
        motivoDescarte: "excessivo",
        observacao: `Acima do teto estatístico (${moeda(teto)}).`,
      };
    }
    if (c.precoUnitario < piso) {
      return {
        ...c,
        situacao: "descartada",
        motivoDescarte: "inexequivel",
        observacao: `Abaixo do piso estatístico (${moeda(piso)}).`,
      };
    }
    return c;
  });
}

function quantil(ordenado: number[], p: number): number {
  if (ordenado.length === 0) return 0;
  const idx = (ordenado.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return ordenado[lo];
  return ordenado[lo] + (ordenado[hi] - ordenado[lo]) * (idx - lo);
}

export function calcularResumo(
  cotacoes: Cotacao[],
  quantidadePlanejada = 1,
  metodoForcado?: "mediana" | "media",
): ResumoEstatistico {
  const validas = cotacoes.filter((c) => c.situacao === "valida");
  const precos = validas.map((c) => c.precoUnitario).sort((a, b) => a - b);
  const qtd = Math.max(1, Number.isFinite(quantidadePlanejada) ? quantidadePlanejada : 1);

  if (precos.length === 0) {
    return {
      total: cotacoes.length,
      validas: 0,
      descartadas: cotacoes.length,
      menorPreco: 0,
      maiorPreco: 0,
      media: 0,
      mediana: 0,
      desvioPadrao: 0,
      coeficienteVariacao: 0,
      metodoRecomendado: "mediana",
      valorReferencia: 0,
      valorEstimadoTotal: 0,
      quantidadePlanejada: qtd,
    };
  }

  const soma = precos.reduce((acc, v) => acc + v, 0);
  const media = soma / precos.length;
  const mediana = quantil(precos, 0.5);
  const variancia =
    precos.length > 1
      ? precos.reduce((acc, v) => acc + (v - media) ** 2, 0) / precos.length
      : 0;
  const desvioPadrao = Math.sqrt(variancia);
  const coeficienteVariacao = media > 0 ? (desvioPadrao / media) * 100 : 0;

  // IN 65/2021 & boas práticas TCU: se CV > 25%, amostra heterogênea -> mediana.
  const metodoRecomendado: "mediana" | "media" = coeficienteVariacao > 25 ? "mediana" : "media";
  const metodoUsado = metodoForcado ?? metodoRecomendado;
  const valorReferencia = metodoUsado === "mediana" ? mediana : media;

  return {
    total: cotacoes.length,
    validas: validas.length,
    descartadas: cotacoes.length - validas.length,
    menorPreco: precos[0],
    maiorPreco: precos[precos.length - 1],
    media: round2(media),
    mediana: round2(mediana),
    desvioPadrao: round2(desvioPadrao),
    coeficienteVariacao: round2(coeficienteVariacao),
    metodoRecomendado,
    valorReferencia: round2(valorReferencia),
    valorEstimadoTotal: round2(valorReferencia * qtd),
    quantidadePlanejada: qtd,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function moeda(v: number): string {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function gerarMemoriaCalculoMarkdown(params: {
  objeto: string;
  codigoCatmat?: string;
  unidade?: string;
  resumo: ResumoEstatistico;
  cotacoes: Cotacao[];
  metodo: "mediana" | "media";
}): string {
  const { objeto, codigoCatmat, unidade, resumo, cotacoes, metodo } = params;
  const linhas: string[] = [
    `# Memória de Cálculo — Pesquisa de Preços (Art. 23, Lei nº 14.133/2021)`,
    "",
    `**Objeto:** ${objeto}`,
    codigoCatmat ? `**Código CATMAT:** ${codigoCatmat}` : "",
    unidade ? `**Unidade de referência:** ${unidade}` : "",
    `**Quantidade planejada:** ${resumo.quantidadePlanejada.toLocaleString("pt-BR")}`,
    `**Data da apuração:** ${new Date().toLocaleString("pt-BR")}`,
    "",
    "## Síntese Estatística",
    "",
    `- Cotações analisadas: **${resumo.total}** (${resumo.validas} válidas, ${resumo.descartadas} descartadas)`,
    `- Menor preço válido: **${moeda(resumo.menorPreco)}**`,
    `- Maior preço válido: **${moeda(resumo.maiorPreco)}**`,
    `- Média aritmética saneada: **${moeda(resumo.media)}**`,
    `- Mediana: **${moeda(resumo.mediana)}**`,
    `- Desvio padrão: **${moeda(resumo.desvioPadrao)}** (CV = ${resumo.coeficienteVariacao.toFixed(1)}%)`,
    `- Critério adotado: **${metodo === "mediana" ? "Mediana" : "Média saneada"}** (${moeda(resumo.valorReferencia)} / unidade)`,
    `- **Valor global estimado:** **${moeda(resumo.valorEstimadoTotal)}**`,
    "",
    "## Cotações Consideradas (Válidas)",
    "",
    "| Fonte | Órgão / Fornecedor | UF | Data | Unidade | Preço Unit. |",
    "|---|---|---:|---|---|---:|",
  ];

  for (const c of cotacoes.filter((x) => x.situacao === "valida")) {
    linhas.push(`| ${c.fonte} | ${c.orgao} (${c.fornecedor}) | ${c.uf} | ${c.data || "—"} | ${c.unidade} | ${moeda(c.precoUnitario)} |`);
  }

  const desc = cotacoes.filter((x) => x.situacao === "descartada");
  if (desc.length > 0) {
    linhas.push("", "## Cotações Descartadas (Saneamento Justificado)", "", "| Órgão / Fornecedor | Preço Unit. | Motivo |", "|---|---:|---|");
    for (const c of desc) {
      const mot = c.motivoDescarte ? ROTULOS_DESCARTE[c.motivoDescarte] : "Descartada";
      linhas.push(`| ${c.orgao} | ${moeda(c.precoUnitario)} | ${mot}${c.observacao ? ` — ${c.observacao}` : ""} |`);
    }
  }

  return linhas.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

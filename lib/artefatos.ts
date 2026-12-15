// Estrutura de cada artefato do ciclo da Lei 14.133/2021.
// Cada seção aponta os dispositivos que a fundamentam; eles entram no contexto da IA.

export type Secao = {
  id: string;
  titulo: string;
  orientacao: string;
  baseLegal: string[];
  obrigatoria?: boolean;
};

export type TipoArtefato = "dfd" | "pca" | "etp" | "riscos" | "tr" | "edital" | "parecer" | "fiscalizacao";

export type Artefato = {
  tipo: TipoArtefato;
  nome: string;
  sigla: string;
  fase: "planejamento" | "selecao" | "execucao";
  descricao: string;
  baseLegal: string[];
  secoes: Secao[];
};

const R = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII"];
const ETP_TITULOS = [
  "Descrição da necessidade",
  "Previsão no plano de contratações anual",
  "Requisitos da contratação",
  "Estimativa das quantidades",
  "Levantamento de mercado",
  "Estimativa do valor da contratação",
  "Descrição da solução como um todo",
  "Justificativa para o parcelamento ou não",
  "Resultados pretendidos",
  "Providências prévias ao contrato",
  "Contratações correlatas e/ou interdependentes",
  "Impactos ambientais e medidas mitigadoras",
  "Posicionamento conclusivo",
];
const ETP_OBRIGATORIOS = new Set(["I", "IV", "VI", "VIII", "XIII"]);

export const ARTEFATOS: Record<TipoArtefato, Artefato> = {
  dfd: {
    tipo: "dfd",
    nome: "Documento de Formalização da Demanda",
    sigla: "DFD",
    fase: "planejamento",
    descricao: "Registro da necessidade pela área requisitante, base para o PCA e o ETP.",
    baseLegal: ["L14133.art18", "L14133.art18-I", "L14133.art40"],
    secoes: [
      { id: "dfd-1", titulo: "1. Justificativa da necessidade", orientacao: "Problema a resolver e interesse público.", baseLegal: ["L14133.art18-I"], obrigatoria: true },
      { id: "dfd-2", titulo: "2. Quantidade e especificação resumida", orientacao: "Quantidade estimada e como foi calculada.", baseLegal: ["L14133.art40-III"], obrigatoria: true },
      { id: "dfd-3", titulo: "3. Previsão de data", orientacao: "Quando o bem ou serviço precisa estar disponível.", baseLegal: [], obrigatoria: true },
      { id: "dfd-4", titulo: "4. Grau de prioridade", orientacao: "Baixa, média ou alta, com o motivo.", baseLegal: [], obrigatoria: true },
      { id: "dfd-5", titulo: "5. Vinculação ao PCA", orientacao: "Item do plano de contratações anual, se houver.", baseLegal: ["L14133.art18", "L14133.art12-VII"], obrigatoria: true },
      { id: "dfd-6", titulo: "6. Área requisitante e responsável", orientacao: "Setor e servidor responsáveis pela demanda.", baseLegal: [], obrigatoria: true },
    ],
  },
  pca: {
    tipo: "pca",
    nome: "Plano de Contratações Anual (Item/Consolidação)",
    sigla: "PCA",
    fase: "planejamento",
    descricao: "Consolidação anual de demandas alinhada às leis orçamentárias (art. 12, VII).",
    baseLegal: ["L14133.art12-VII", "L14133.art12-p1", "L14133.art174-p2-I"],
    secoes: [
      { id: "pca-1", titulo: "1. Identificação do item e classe de objeto", orientacao: "Objeto, categoria e unidade demandante.", baseLegal: ["L14133.art12-VII"], obrigatoria: true },
      { id: "pca-2", titulo: "2. Alinhamento ao planejamento estratégico e orçamento", orientacao: "Compatibilidade com LOA/LDO e metas do órgão.", baseLegal: ["L14133.art12-VII", "L14133.art18"], obrigatoria: true },
      { id: "pca-3", titulo: "3. Estimativa preliminar de valor e cronograma", orientacao: "Valor estimado e mês previsto para início do processo.", baseLegal: ["L14133.art12-p1"], obrigatoria: true },
      { id: "pca-4", titulo: "4. Publicação e transparência no PNCP", orientacao: "Previsão de divulgação no sítio eletrônico oficial e no PNCP.", baseLegal: ["L14133.art12-p1", "L14133.art174-p2-I"], obrigatoria: true },
    ],
  },
  etp: {
    tipo: "etp",
    nome: "Estudo Técnico Preliminar",
    sigla: "ETP",
    fase: "planejamento",
    descricao: "Os 13 elementos do art. 18, § 1º, com os obrigatórios do § 2º destacados.",
    baseLegal: ["L14133.art6-XX", "L14133.art18-p1", "L14133.art18-p2"],
    secoes: R.map((r, i) => ({
      id: `etp-${r}`,
      titulo: `${r}. ${ETP_TITULOS[i]}`,
      orientacao: `Elemento do art. 18, § 1º, ${r}.`,
      baseLegal: [
        `L14133.art18-p1-${r}`,
        ...(r === "VIII" ? ["L14133.art40-V-b", "L14133.art40-p2", "L14133.art40-p3"] : []),
        ...(r === "VI" ? ["L14133.art23", "L14133.art23-p1"] : []),
        ...(r === "II" ? ["L14133.art18", "L14133.art12-VII"] : []),
      ],
      obrigatoria: ETP_OBRIGATORIOS.has(r),
    })),
  },
  riscos: {
    tipo: "riscos",
    nome: "Mapa de Riscos",
    sigla: "Riscos",
    fase: "planejamento",
    descricao: "Análise dos riscos da licitação e da execução (art. 18, X) e matriz de alocação (art. 22).",
    baseLegal: ["L14133.art18-X", "L14133.art22", "L14133.art22-p1", "L14133.art6-XXVII"],
    secoes: [
      { id: "riscos-1", titulo: "1. Riscos da fase de planejamento e licitação", orientacao: "Para cada risco: descrição, probabilidade, impacto, ação preventiva e responsável.", baseLegal: ["L14133.art18-X"], obrigatoria: true },
      { id: "riscos-2", titulo: "2. Riscos da execução contratual", orientacao: "Inclua riscos logísticos regionais (ex.: transporte fluvial, sazonalidade de cheias) quando o contexto indicar.", baseLegal: ["L14133.art18-X", "L14133.art6-XXVII-a"], obrigatoria: true },
      { id: "riscos-3", titulo: "3. Alocação de riscos entre as partes", orientacao: "Quem assume cada risco e mecanismos de mitigação.", baseLegal: ["L14133.art22", "L14133.art22-p1"], obrigatoria: true },
    ],
  },
  tr: {
    tipo: "tr",
    nome: "Termo de Referência",
    sigla: "TR",
    fase: "planejamento",
    descricao: "Elementos do art. 6º, XXIII, mais os do art. 40, § 1º, para compras.",
    baseLegal: ["L14133.art6-XXIII", "L14133.art40-p1"],
    secoes: [
      ["a", "Definição do objeto"],
      ["b", "Fundamentação da contratação"],
      ["c", "Descrição da solução como um todo"],
      ["d", "Requisitos da contratação"],
      ["e", "Modelo de execução do objeto"],
      ["f", "Modelo de gestão do contrato"],
      ["g", "Critérios de medição e de pagamento"],
      ["h", "Forma e critérios de seleção do fornecedor"],
      ["i", "Estimativa do valor da contratação"],
      ["j", "Adequação orçamentária"],
    ].map(([l, t]) => ({
      id: `tr-${l}`,
      titulo: `${l}) ${t}`,
      orientacao: `Elemento do art. 6º, XXIII, "${l}".`,
      baseLegal: [
        `L14133.art6-XXIII-${l}`,
        ...(l === "a" ? ["L14133.art40-p1-I"] : []),
        ...(l === "e" ? ["L14133.art40-p1-II"] : []),
        ...(l === "h" ? ["L14133.art6-XLI"] : []),
        ...(l === "i" ? ["L14133.art23-p1"] : []),
      ],
      obrigatoria: true,
    })),
  },
  edital: {
    tipo: "edital",
    nome: "Minuta de Edital de Licitação",
    sigla: "Edital",
    fase: "selecao",
    descricao: "Minuta estruturada conforme art. 25 da Lei 14.133/2021, vinculada ao TR e ao ETP.",
    baseLegal: ["L14133.art25", "L14133.art54", "L14133.art55"],
    secoes: [
      { id: "edital-1", titulo: "1. Preâmbulo, objeto e regime legal", orientacao: "Modalidade, critério de julgamento, objeto e normas aplicáveis.", baseLegal: ["L14133.art25", "L14133.art6-XLI"], obrigatoria: true },
      { id: "edital-2", titulo: "2. Condições de participação e impedimentos", orientacao: "Credenciamento, vedações e tratamento diferenciado ME/EPP.", baseLegal: ["L14133.art14", "L14133.art4"], obrigatoria: true },
      { id: "edital-3", titulo: "3. Julgamento de propostas e lances", orientacao: "Critério de julgamento, modo de disputa e critérios de desempate.", baseLegal: ["L14133.art25", "L14133.art59"], obrigatoria: true },
      { id: "edital-4", titulo: "4. Habilitação e documentação exigida", orientacao: "Habilitação jurídica, técnica, fiscal e econômico-financeira.", baseLegal: ["L14133.art62", "L14133.art63"], obrigatoria: true },
      { id: "edital-5", titulo: "5. Impugnações, recursos, sanções e anexos", orientacao: "Prazos de impugnação/recurso, infrações e anexos obrigatórios (TR, Minuta de Contrato).", baseLegal: ["L14133.art164", "L14133.art165", "L14133.art155"], obrigatoria: true },
    ],
  },
  parecer: {
    tipo: "parecer",
    nome: "Apoio ao Parecer Jurídico",
    sigla: "Parecer",
    fase: "selecao",
    descricao: "Nota de verificação prévia de legalidade para apoio à assessoria jurídica (art. 53).",
    baseLegal: ["L14133.art53", "L14133.art53-p1", "L14133.art53-p4"],
    secoes: [
      { id: "par-1", titulo: "1. Síntese do processo e objeto submetido", orientacao: "Resumo dos autos, modalidade escolhida e valor estimado.", baseLegal: ["L14133.art53"], obrigatoria: true },
      { id: "par-2", titulo: "2. Conformidade da fase preparatória", orientacao: "Verificação de DFD, PCA, ETP, Mapa de Riscos, TR e pesquisa de preços.", baseLegal: ["L14133.art18", "L14133.art23", "L14133.art53-p1-I"], obrigatoria: true },
      { id: "par-3", titulo: "3. Análise da minuta de edital e cláusulas essenciais", orientacao: "Adequação de critérios de julgamento, habilitação e prazos.", baseLegal: ["L14133.art25", "L14133.art53-p1-II"], obrigatoria: true },
      { id: "par-4", titulo: "4. Recomendações e ressalvas antes da aprovação", orientacao: "Pontos que exigem ajuste ou saneamento pelo agente responsável.", baseLegal: ["L14133.art53-p3"], obrigatoria: true },
    ],
  },
  fiscalizacao: {
    tipo: "fiscalizacao",
    nome: "Relatório de Fiscalização / Aditivo",
    sigla: "Fiscalização",
    fase: "execucao",
    descricao: "Registro de acompanhamento contratual, ocorrências, prorrogação ou penalidades (arts. 107, 117, 124, 158).",
    baseLegal: ["L14133.art117", "L14133.art107", "L14133.art124", "L14133.art158"],
    secoes: [
      { id: "fisc-1", titulo: "1. Identificação do contrato e período fiscalizado", orientacao: "Número do contrato, objeto, contratada, vigência e saldo.", baseLegal: ["L14133.art117"], obrigatoria: true },
      { id: "fisc-2", titulo: "2. Execução, medições e ocorrências registradas", orientacao: "Cumprimento de entregas, SLA, atestes e evidências do diário do fiscal.", baseLegal: ["L14133.art117-p1", "L14133.art117-p2"], obrigatoria: true },
      { id: "fisc-3", titulo: "3. Providências: prorrogação, alteração ou penalidade", orientacao: "Fundamentação de termo aditivo (art. 124), prorrogação (art. 107) ou notificação (art. 158).", baseLegal: ["L14133.art107", "L14133.art124", "L14133.art158"], obrigatoria: true },
    ],
  },
};

export const LISTA_ARTEFATOS = Object.values(ARTEFATOS);

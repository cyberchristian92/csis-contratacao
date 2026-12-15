// Estrutura de cada artefato. Cada seção aponta os dispositivos da Lei 14.133
// que a fundamentam; eles sempre entram no contexto enviado ao modelo.

export type Secao = {
  id: string;
  titulo: string;
  orientacao: string;
  baseLegal: string[];
  obrigatoria?: boolean;
};

export type TipoArtefato = "dfd" | "etp" | "tr" | "riscos";

export type Artefato = {
  tipo: TipoArtefato;
  nome: string;
  sigla: string;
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
  etp: {
    tipo: "etp",
    nome: "Estudo Técnico Preliminar",
    sigla: "ETP",
    descricao: "Os 13 elementos do art. 18, § 1º, com os obrigatórios do § 2º destacados.",
    baseLegal: ["L14133.art6-XX", "L14133.art18-p1", "L14133.art18-p2"],
    secoes: R.map((r, i) => ({
      id: `etp-${r}`,
      titulo: `${r}. ${ETP_TITULOS[i]}`,
      orientacao: `Elemento do art. 18, § 1º, ${r}.`,
      baseLegal: [`L14133.art18-p1-${r}`, ...(r === "VIII" ? ["L14133.art40-V-b", "L14133.art40-p2", "L14133.art40-p3"] : []), ...(r === "VI" ? ["L14133.art23", "L14133.art23-p1"] : []), ...(r === "II" ? ["L14133.art18"] : [])],
      obrigatoria: ETP_OBRIGATORIOS.has(r),
    })),
  },
  tr: {
    tipo: "tr",
    nome: "Termo de Referência",
    sigla: "TR",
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
      baseLegal: [`L14133.art6-XXIII-${l}`, ...(l === "a" ? ["L14133.art40-p1-I"] : []), ...(l === "e" ? ["L14133.art40-p1-II"] : []), ...(l === "h" ? ["L14133.art6-XLI"] : []), ...(l === "i" ? ["L14133.art23-p1"] : [])],
      obrigatoria: true,
    })),
  },
  dfd: {
    tipo: "dfd",
    nome: "Documento de Formalização da Demanda",
    sigla: "DFD",
    descricao: "Registro da necessidade pela área requisitante, base para o PCA e o ETP.",
    baseLegal: ["L14133.art18", "L14133.art18-I", "L14133.art40"],
    secoes: [
      { id: "dfd-1", titulo: "1. Justificativa da necessidade", orientacao: "Problema a resolver e interesse público.", baseLegal: ["L14133.art18-I"], obrigatoria: true },
      { id: "dfd-2", titulo: "2. Quantidade e especificação resumida", orientacao: "Quantidade estimada e como foi calculada.", baseLegal: ["L14133.art40-III"], obrigatoria: true },
      { id: "dfd-3", titulo: "3. Previsão de data", orientacao: "Quando o bem ou serviço precisa estar disponível.", baseLegal: [], obrigatoria: true },
      { id: "dfd-4", titulo: "4. Grau de prioridade", orientacao: "Baixa, média ou alta, com o motivo.", baseLegal: [], obrigatoria: true },
      { id: "dfd-5", titulo: "5. Vinculação ao PCA", orientacao: "Item do plano de contratações anual, se houver.", baseLegal: ["L14133.art18"], obrigatoria: true },
      { id: "dfd-6", titulo: "6. Área requisitante e responsável", orientacao: "Setor e servidor responsáveis pela demanda.", baseLegal: [], obrigatoria: true },
    ],
  },
  riscos: {
    tipo: "riscos",
    nome: "Mapa de Riscos",
    sigla: "Riscos",
    descricao: "Análise dos riscos da licitação e da execução (art. 18, X) e matriz de alocação (art. 22).",
    baseLegal: ["L14133.art18-X", "L14133.art22", "L14133.art22-p1", "L14133.art6-XXVII"],
    secoes: [
      { id: "riscos-1", titulo: "1. Riscos da fase de planejamento e licitação", orientacao: "Para cada risco: descrição, probabilidade, impacto, ação preventiva e responsável.", baseLegal: ["L14133.art18-X"], obrigatoria: true },
      { id: "riscos-2", titulo: "2. Riscos da execução contratual", orientacao: "Inclua riscos logísticos regionais (ex.: transporte fluvial, sazonalidade de cheias) quando o contexto indicar.", baseLegal: ["L14133.art18-X", "L14133.art6-XXVII-a"], obrigatoria: true },
      { id: "riscos-3", titulo: "3. Alocação de riscos entre as partes", orientacao: "Quem assume cada risco e mecanismos de mitigação.", baseLegal: ["L14133.art22", "L14133.art22-p1"], obrigatoria: true },
    ],
  },
};

export const LISTA_ARTEFATOS = Object.values(ARTEFATOS);

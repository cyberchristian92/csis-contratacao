"use client";

import type { TipoArtefato } from "@/lib/artefatos";
import type { Dispositivo } from "@/lib/corpus";
import type { ResultadoGeracao } from "@/lib/gerar";
import type { ResumoEstatistico } from "@/lib/precos";
import { sha256 } from "@/lib/integridade";
import {
  criarEventoTrilha,
  type EventoTrilha,
  type PerfilAcesso,
} from "@/lib/trilha";

export const CHAVE_WORKSPACE = "contrata:workspace:v1";

export const ETAPAS_FLUXO = [
  "DFD",
  "Pesquisa de preços",
  "ETP",
  "Mapa de riscos",
  "TR",
  "Parecer jurídico",
  "Edital",
  "PNCP",
  "Contrato",
] as const;

export type VersaoArtefato = {
  id: string;
  processoId: string;
  tipo: TipoArtefato;
  versao: number;
  status: "rascunho" | "revisado" | "assinado";
  autor: string;
  perfil: PerfilAcesso;
  criadoEm: string;
  hash: string;
  textoPlano: string;
  resultado: ResultadoGeracao;
};

export type PesquisaSalva = {
  codigoCatmat: string;
  objeto: string;
  uf: string;
  unidade: string;
  metodo: "mediana" | "media";
  resumo: ResumoEstatistico;
  salvaEm: string;
  memoriaMarkdown: string;
};

export type Processo = {
  id: string;
  numero: string;
  orgao: string;
  objeto: string;
  modalidade: string;
  requisitante: string;
  etapaAtual: number; // 1..9
  prazoDias: number;
  valorEstimado: number;
  criadoEm: string;
  atualizadoEm: string;
  pesquisaPreco?: PesquisaSalva;
};

export type EventoFiscal = {
  id: string;
  data: string;
  tipo: "ateste" | "ocorrencia" | "notificacao" | "aditivo";
  descricao: string;
  evidenciaHash: string;
  autor: string;
};

export type Contrato = {
  id: string;
  numero: string;
  processoNumero: string;
  objeto: string;
  contratada: string;
  fiscal: string;
  vigenciaFim: string; // YYYY-MM-DD
  garantiaFim: string; // YYYY-MM-DD
  valorGlobal: number;
  saldoPercentual: number;
  diario: EventoFiscal[];
};

export type Workspace = {
  ator: string;
  perfil: PerfilAcesso;
  processos: Processo[];
  versoes: VersaoArtefato[];
  contratos: Contrato[];
  trilha: EventoTrilha[];
  processoAtivoId: string;
  rascunhoPrePreenchido?: {
    processoId?: string;
    tipo?: TipoArtefato;
    dados: Record<string, string>;
  };
};

export function serializarResultadoParaTexto(r: ResultadoGeracao): string {
  return r.secoes
    .map((s) => `${s.id.toUpperCase()}\n${s.paragrafos.map((p) => p.texto).join("\n")}`)
    .join("\n\n");
}

function resultadoExemplo(versao: 1 | 2, textoParcelamento: string, hash: string): ResultadoGeracao {
  return {
    tipo: "etp",
    secoes: [
      {
        id: "etp-I",
        paragrafos: [
          {
            texto:
              "A Imprensa Oficial do Estado do Pará (IOEPA) necessita de aquisição contínua de papel offset 75 g/m² para impressão do Diário Oficial do Estado e publicações institucionais.",
            fontes: ["INFO.orgao", "INFO.objeto", "L14133.art18-p1-I"],
            descartadas: [],
            status: "misto",
          },
        ],
      },
      {
        id: "etp-II",
        paragrafos: [
          {
            texto: "A demanda encontra-se prevista no Plano de Contratações Anual (PCA 2027, item 37), alinhada ao orçamento do órgão.",
            fontes: ["INFO.pca", "L14133.art18-p1-II", "L14133.art12-VII"],
            descartadas: [],
            status: "misto",
          },
        ],
      },
      {
        id: "etp-IV",
        paragrafos: [
          {
            texto: "Estima-se o quantitativo anual de 22.080 resmas, calculado com base na média histórica mensal de 1.840 resmas nos últimos 12 meses.",
            fontes: ["INFO.quantidade", "L14133.art18-p1-IV"],
            descartadas: [],
            status: "misto",
          },
        ],
      },
      {
        id: "etp-VI",
        paragrafos: [
          {
            texto:
              "Com base em pesquisa de preços saneada no Compras.gov.br (CATMAT 461819), estimou-se o valor unitário referencial de R$ 28,40 por resma, totalizando R$ 627.072,00.",
            fontes: ["INFO.valor", "L14133.art18-p1-VI", "L14133.art23-p1-I"],
            descartadas: [],
            status: "misto",
          },
        ],
      },
      {
        id: "etp-VIII",
        paragrafos: [
          {
            texto: textoParcelamento,
            fontes: ["L14133.art18-p1-VIII", "L14133.art40-V-b"],
            descartadas: [],
            status: "lei",
          },
        ],
      },
      {
        id: "etp-XIII",
        paragrafos: [
          {
            texto:
              versao === 2
                ? "Conclui-se pela viabilidade técnica e econômica da contratação via Pregão Eletrônico, com entregas parceladas no almoxarifado central em Belém/PA."
                : "[A COMPLETAR: posicionamento conclusivo após validação da pesquisa de preços.]",
            fontes: versao === 2 ? ["INFO.local", "L14133.art18-p1-XIII"] : ["L14133.art18-p1-XIII"],
            descartadas: [],
            status: versao === 2 ? "misto" : "lei",
          },
        ],
      },
    ],
    pendencias: versao === 1 ? ["Validar pesquisa de preços e concluir seção XIII."] : [],
    relatorio: {
      totalParagrafos: 6,
      semFonte: 0,
      citacoesDescartadas: 0,
      coberturaPercentual: 100,
    },
    registro: {
      modelo: "modelo-demonstracao",
      geradoEm: versao === 1 ? "2026-12-14T10:15:00.000Z" : "2026-12-15T14:22:00.000Z",
      duracaoMs: 1420,
      tokens: 890,
    },
    hash,
    fatos: [
      { id: "INFO.orgao", rotulo: "Órgão ou entidade", valor: "Imprensa Oficial do Estado do Pará (IOEPA)" },
      { id: "INFO.objeto", rotulo: "Objeto da contratação", valor: "Papel offset 75 g/m², formato A4" },
      { id: "INFO.quantidade", rotulo: "Quantidade e memória de cálculo", valor: "22.080 resmas em 12 meses" },
      { id: "INFO.valor", rotulo: "Valor estimado e fonte dos preços", valor: "R$ 28,40 por resma (Compras.gov.br / PNCP)" },
      { id: "INFO.pca", rotulo: "Item do PCA", valor: "PCA 2027, item 37" },
      { id: "INFO.local", rotulo: "Local de execução e logística", valor: "Belém/PA; almoxarifado central" },
    ],
    citados: {} as Record<string, Dispositivo>,
  };
}

export async function criarWorkspaceInicial(): Promise<Workspace> {
  const r1 = resultadoExemplo(
    1,
    "Não se aplica parcelamento da entrega no exercício inicial.",
    "e810c4a21b9d77c2000000000000000000000000000000000000000000005b19",
  );
  const r2 = resultadoExemplo(
    2,
    "Recomenda-se a adjudicação por item e entregas parceladas mensais, atendendo ao princípio do parcelamento quando técnica e economicamente viável.",
    "7c1e9a4b320d11e000000000000000000000000000000000000000000000f04b",
  );
  r1.hash = await sha256(serializarResultadoParaTexto(r1));
  r2.hash = await sha256(serializarResultadoParaTexto(r2));

  const versoes: VersaoArtefato[] = [
    {
      id: "ver-etp-1",
      processoId: "proc-2027-014",
      tipo: "etp",
      versao: 1,
      status: "revisado",
      autor: "Ana Ribeiro",
      perfil: "Planejamento",
      criadoEm: "2026-12-14T10:15:00.000Z",
      hash: r1.hash,
      textoPlano: serializarResultadoParaTexto(r1),
      resultado: r1,
    },
    {
      id: "ver-etp-2",
      processoId: "proc-2027-014",
      tipo: "etp",
      versao: 2,
      status: "revisado",
      autor: "Ana Ribeiro",
      perfil: "Agente de Contratação",
      criadoEm: "2026-12-15T14:22:00.000Z",
      hash: r2.hash,
      textoPlano: serializarResultadoParaTexto(r2),
      resultado: r2,
    },
  ];

  const trilha: EventoTrilha[] = [];
  const eventosBase: {
    processoId: string;
    ator: string;
    perfil: PerfilAcesso;
    acao: string;
    detalhe: string;
    hashConteudo?: string;
    timestamp: string;
  }[] = [
    {
      processoId: "proc-2027-014",
      ator: "Carlos Mendes",
      perfil: "Requisitante",
      acao: "Processo instaurado (exemplo)",
      detalhe: "Abertura do processo 2027/014 — Papel offset 75 g/m², formato A4 (IOEPA).",
      timestamp: "2026-12-12T09:40:00.000Z",
    },
    {
      processoId: "proc-2027-014",
      ator: "Ana Ribeiro",
      perfil: "Planejamento",
      acao: "ETP v1 gerado",
      detalhe: "Primeira minuta estruturada do ETP (art. 18, § 1º) com citação conferida.",
      hashConteudo: r1.hash,
      timestamp: "2026-12-14T10:15:00.000Z",
    },
    {
      processoId: "proc-2027-014",
      ator: "Ana Ribeiro",
      perfil: "Agente de Contratação",
      acao: "ETP v2 revisado",
      detalhe: "Incluída justificativa de parcelamento (art. 40, V, b) e concluída seção XIII.",
      hashConteudo: r2.hash,
      timestamp: "2026-12-15T14:22:00.000Z",
    },
  ];

  for (const eb of eventosBase) {
    trilha.push(await criarEventoTrilha(trilha, eb));
  }

  return {
    ator: "Ana Ribeiro",
    perfil: "Agente de Contratação",
    processoAtivoId: "proc-2027-014",
    processos: [
      {
        id: "proc-2027-014",
        numero: "2027/014 (exemplo)",
        orgao: "Imprensa Oficial do Estado do Pará (IOEPA)",
        objeto: "Papel offset 75 g/m², formato A4 (22.080 resmas)",
        modalidade: "Pregão Eletrônico",
        requisitante: "Gerência Gráfica",
        etapaAtual: 3,
        prazoDias: 3,
        valorEstimado: 627072,
        criadoEm: "2026-12-12T09:40:00.000Z",
        atualizadoEm: "2026-12-15T14:22:00.000Z",
      },
      {
        id: "proc-2027-011",
        numero: "2027/011 (exemplo)",
        orgao: "IOEPA",
        objeto: "Manutenção preventiva de impressoras rotativas",
        modalidade: "Pregão Eletrônico",
        requisitante: "Parque Gráfico",
        etapaAtual: 5,
        prazoDias: 5,
        valorEstimado: 412000,
        criadoEm: "2026-12-05T11:00:00.000Z",
        atualizadoEm: "2026-12-14T16:10:00.000Z",
      },
      {
        id: "proc-2027-009",
        numero: "2027/009 (exemplo)",
        orgao: "IOEPA",
        objeto: "Óleo diesel S10 para embarcações e geradores",
        modalidade: "Pregão Eletrônico",
        requisitante: "Logística",
        etapaAtual: 6,
        prazoDias: -1,
        valorEstimado: 248500,
        criadoEm: "2026-11-28T08:30:00.000Z",
        atualizadoEm: "2026-12-15T09:00:00.000Z",
      },
    ],
    versoes,
    contratos: [
      {
        id: "ctr-031-2025",
        numero: "031/2025 (exemplo)",
        processoNumero: "2025/044",
        objeto: "Serviços de limpeza e conservação predial",
        contratada: "Norte Limp Serviços Ltda.",
        fiscal: "João Silva",
        vigenciaFim: "2027-01-05",
        garantiaFim: "2027-01-05",
        valorGlobal: 384000,
        saldoPercentual: 12,
        diario: [
          {
            id: "df-1",
            data: "2026-11-30",
            tipo: "ateste",
            descricao: "Medição mensal de novembro atestada sem ressalvas.",
            evidenciaHash: "b41a9e33d08f12c0",
            autor: "João Silva",
          },
        ],
      },
      {
        id: "ctr-027-2026",
        numero: "027/2026 (exemplo)",
        processoNumero: "2026/019",
        objeto: "Link dedicado de internet e redundância",
        contratada: "Amazônia Telecom S.A.",
        fiscal: "Rita Lima",
        vigenciaFim: "2027-10-15",
        garantiaFim: "2027-10-15",
        valorGlobal: 192000,
        saldoPercentual: 74,
        diario: [
          {
            id: "df-2",
            data: "2026-12-09",
            tipo: "ocorrencia",
            descricao: "Indisponibilidade de 6h no link principal; log e print anexados para apuração de glosa.",
            evidenciaHash: "9f2c7140ab12e5a1",
            autor: "Rita Lima",
          },
          {
            id: "df-3",
            data: "2026-11-30",
            tipo: "ateste",
            descricao: "Medição de novembro atestada com ressalva de SLA.",
            evidenciaHash: "3d8e1102f980bc44",
            autor: "Rita Lima",
          },
        ],
      },
      {
        id: "ctr-019-2026",
        numero: "019/2026 (exemplo)",
        processoNumero: "2026/011",
        objeto: "Manutenção predial preventiva e corretiva",
        contratada: "Pará Engenharia Ltda.",
        fiscal: "Paula Costa",
        vigenciaFim: "2027-05-20",
        garantiaFim: "2027-01-18",
        valorGlobal: 540000,
        saldoPercentual: 48,
        diario: [],
      },
    ],
    trilha,
  };
}

export async function carregarWorkspace(): Promise<Workspace> {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(CHAVE_WORKSPACE);
      if (raw) {
        const parsed = JSON.parse(raw) as Workspace;
        if (parsed && Array.isArray(parsed.processos) && Array.isArray(parsed.trilha)) {
          return parsed;
        }
      }
    } catch {
      // Se corrompido, recria o workspace inicial limpo.
    }
  }
  const inicial = await criarWorkspaceInicial();
  salvarWorkspace(inicial);
  return inicial;
}

export function salvarWorkspace(ws: Workspace): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CHAVE_WORKSPACE, JSON.stringify(ws));
  } catch {
    // Quota excedida ou modo privado restrito.
  }
}

export async function resetarWorkspace(): Promise<Workspace> {
  const inicial = await criarWorkspaceInicial();
  salvarWorkspace(inicial);
  return inicial;
}

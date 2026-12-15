import { sha256 } from "@/lib/integridade";

// Trilha de auditoria append-only encadeada por SHA-256 e comparação de versões (diff).
export const HASH_GENESE = "0000000000000000000000000000000000000000000000000000000000000000";

export type PerfilAcesso =
  | "Requisitante"
  | "Planejamento"
  | "Pesquisa de Preços"
  | "Jurídico"
  | "Agente de Contratação"
  | "Fiscal de Contrato"
  | "Auditor (somente leitura)";

export const PERFIS: { nome: PerfilAcesso; descricao: string; podeEditar: boolean; podeAssinar: boolean }[] = [
  { nome: "Agente de Contratação", descricao: "Coordena o fluxo, edita artefatos e conduz o processo", podeEditar: true, podeAssinar: true },
  { nome: "Planejamento", descricao: "Elabora DFD, PCA, ETP, Mapa de Riscos e TR", podeEditar: true, podeAssinar: true },
  { nome: "Pesquisa de Preços", descricao: "Apura cotações e saneamento estatístico (art. 23)", podeEditar: true, podeAssinar: false },
  { nome: "Requisitante", descricao: "Formaliza a demanda e necessidades do setor", podeEditar: true, podeAssinar: true },
  { nome: "Jurídico", descricao: "Analisa conformidade legal e apoia parecer (art. 53)", podeEditar: true, podeAssinar: true },
  { nome: "Fiscal de Contrato", descricao: "Registra ocorrências, medições e atestes (art. 117)", podeEditar: true, podeAssinar: true },
  { nome: "Auditor (somente leitura)", descricao: "Verifica trilha, hashes e exporta relatórios ao TCE", podeEditar: false, podeAssinar: false },
];

export type EventoTrilha = {
  id: string;
  seq: number;
  timestamp: string;
  processoId: string;
  ator: string;
  perfil: PerfilAcesso;
  acao: string;
  detalhe: string;
  hashConteudo?: string;
  prevHash: string;
  hash: string;
};

export async function calcularHashEvento(
  ev: Omit<EventoTrilha, "hash">,
): Promise<string> {
  const payload = JSON.stringify({
    id: ev.id,
    seq: ev.seq,
    timestamp: ev.timestamp,
    processoId: ev.processoId,
    ator: ev.ator,
    perfil: ev.perfil,
    acao: ev.acao,
    detalhe: ev.detalhe,
    hashConteudo: ev.hashConteudo ?? "",
    prevHash: ev.prevHash,
  });
  return sha256(payload);
}

export async function criarEventoTrilha(
  trilhaAtual: EventoTrilha[],
  dados: {
    processoId: string;
    ator: string;
    perfil: PerfilAcesso;
    acao: string;
    detalhe: string;
    hashConteudo?: string;
    timestamp?: string;
  },
): Promise<EventoTrilha> {
  const ultimo = trilhaAtual[trilhaAtual.length - 1];
  const seq = ultimo ? ultimo.seq + 1 : 1;
  const prevHash = ultimo ? ultimo.hash : HASH_GENESE;
  const timestamp = dados.timestamp ?? new Date().toISOString();
  const base: Omit<EventoTrilha, "hash"> = {
    id: `ev-${seq}-${timestamp.slice(11, 19).replace(/:/g, "")}`,
    seq,
    timestamp,
    processoId: dados.processoId,
    ator: dados.ator,
    perfil: dados.perfil,
    acao: dados.acao,
    detalhe: dados.detalhe,
    hashConteudo: dados.hashConteudo,
    prevHash,
  };
  const hash = await calcularHashEvento(base);
  return { ...base, hash };
}

export type ResultadoVerificacaoCadeia = {
  integra: boolean;
  totalEventos: number;
  eventosVerificados: number;
  erroEmSeq?: number;
  motivo?: string;
  hashRaiz: string;
};

export async function verificarCadeia(
  trilha: EventoTrilha[],
): Promise<ResultadoVerificacaoCadeia> {
  if (trilha.length === 0) {
    return { integra: true, totalEventos: 0, eventosVerificados: 0, hashRaiz: HASH_GENESE };
  }

  let esperadoPrev = HASH_GENESE;
  for (let i = 0; i < trilha.length; i++) {
    const ev = trilha[i];
    if (ev.prevHash !== esperadoPrev) {
      return {
        integra: false,
        totalEventos: trilha.length,
        eventosVerificados: i,
        erroEmSeq: ev.seq,
        motivo: `Quebra de encadeamento no evento #${ev.seq} (prevHash divergente).`,
        hashRaiz: trilha[trilha.length - 1].hash,
      };
    }
    const { hash, ...semHash } = ev;
    const recalculado = await calcularHashEvento(semHash);
    if (recalculado !== hash) {
      return {
        integra: false,
        totalEventos: trilha.length,
        eventosVerificados: i,
        erroEmSeq: ev.seq,
        motivo: `Conteúdo adulterado no evento #${ev.seq} (hash não confere).`,
        hashRaiz: trilha[trilha.length - 1].hash,
      };
    }
    esperadoPrev = hash;
  }

  return {
    integra: true,
    totalEventos: trilha.length,
    eventosVerificados: trilha.length,
    hashRaiz: trilha[trilha.length - 1].hash,
  };
}

export type LinhaDiff = { tipo: "igual" | "removido" | "adicionado"; texto: string };

/** Diff por linha baseado em LCS simples para comparar versões de artefatos. */
export function diffLinhas(anterior: string, atual: string): LinhaDiff[] {
  const a = anterior.split("\n");
  const b = atual.split("\n");
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const out: LinhaDiff[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ tipo: "igual", texto: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ tipo: "removido", texto: a[i] });
      i++;
    } else {
      out.push({ tipo: "adicionado", texto: b[j] });
      j++;
    }
  }
  while (i < m) out.push({ tipo: "removido", texto: a[i++] });
  while (j < n) out.push({ tipo: "adicionado", texto: b[j++] });
  return out;
}

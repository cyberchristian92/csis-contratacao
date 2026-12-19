"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { TipoArtefato } from "@/lib/artefatos";
import type { ResultadoGeracao } from "@/lib/gerar";
import { sha256 } from "@/lib/integridade";
import {
  carregarWorkspace,
  resetarWorkspace,
  salvarWorkspace,
  serializarResultadoParaTexto,
  type Contrato,
  type EventoFiscal,
  type PesquisaSalva,
  type Processo,
  type VersaoArtefato,
  type Workspace,
} from "@/lib/armazenamento";
import { criarEventoTrilha, PERFIS, type PerfilAcesso } from "@/lib/trilha";
import type { UsuarioSessao } from "@/lib/permissoes";

type Ctx = {
  ws: Workspace | null;
  carregado: boolean;
  podeEditar: boolean;
  podeAssinar: boolean;
  definirPerfil: (perfil: PerfilAcesso, ator?: string) => void;
  definirProcessoAtivo: (id: string) => void;
  criarProcesso: (p: { numero: string; orgao: string; objeto: string; modalidade: string; requisitante: string }) => Promise<Processo>;
  salvarVersaoArtefato: (params: {
    processoId: string;
    resultado: ResultadoGeracao;
    status: "rascunho" | "revisado" | "assinado";
    acao: string;
    detalhe: string;
  }) => Promise<VersaoArtefato>;
  assinarVersao: (versaoId: string) => Promise<void>;
  salvarPesquisaNoProcesso: (processoId: string, pesquisa: PesquisaSalva) => Promise<void>;
  enviarParaGerador: (dados: Record<string, string>, tipo?: TipoArtefato, processoId?: string) => void;
  registrarEventoFiscal: (contratoId: string, evento: Omit<EventoFiscal, "id" | "evidenciaHash" | "autor">, arquivoTexto?: string) => Promise<void>;
  criarContrato: (c: Omit<Contrato, "id" | "diario">) => Promise<void>;
  registrarNaTrilha: (acao: string, detalhe: string, processoId?: string, hashConteudo?: string) => Promise<void>;
  restaurarDemonstracao: () => Promise<void>;
};

const WorkspaceContext = createContext<Ctx | null>(null);

export function WorkspaceProvider({
  children,
  usuario,
}: {
  children: React.ReactNode;
  usuario?: UsuarioSessao;
}) {
  const [ws, setWs] = useState<Workspace | null>(null);

  useEffect(() => {
    carregarWorkspace().then((carregado) => {
      if (usuario) {
        setWs({ ...carregado, ator: usuario.nome, perfil: usuario.perfil });
      } else {
        setWs(carregado);
      }
    });
  }, [usuario]);

  const persistir = useCallback((proximo: Workspace) => {
    setWs(proximo);
    salvarWorkspace(proximo);
  }, []);

  const perfilInfo = PERFIS.find((p) => p.nome === (usuario?.perfil ?? ws?.perfil)) ?? PERFIS[0];
  const podeEditar = usuario ? usuario.podeEditar : perfilInfo.podeEditar;
  const podeAssinar = usuario ? usuario.podeAssinar : perfilInfo.podeAssinar;

  const definirPerfil = useCallback(
    (perfil: PerfilAcesso, ator?: string) => {
      if (!ws) return;
      persistir({ ...ws, perfil, ator: ator ?? ws.ator });
    },
    [ws, persistir],
  );

  const definirProcessoAtivo = useCallback(
    (id: string) => {
      if (!ws) return;
      persistir({ ...ws, processoAtivoId: id });
    },
    [ws, persistir],
  );

  const registrarNaTrilha = useCallback(
    async (acao: string, detalhe: string, processoId?: string, hashConteudo?: string) => {
      if (!ws) return;
      const ev = await criarEventoTrilha(ws.trilha, {
        processoId: processoId ?? ws.processoAtivoId,
        ator: ws.ator,
        perfil: ws.perfil,
        acao,
        detalhe,
        hashConteudo,
      });
      persistir({ ...ws, trilha: [...ws.trilha, ev] });
    },
    [ws, persistir],
  );

  const criarProcesso = useCallback(
    async (p: { numero: string; orgao: string; objeto: string; modalidade: string; requisitante: string }) => {
      const agora = new Date().toISOString();
      const novo: Processo = {
        id: `proc-${Date.now()}`,
        numero: p.numero.trim(),
        orgao: p.orgao.trim(),
        objeto: p.objeto.trim(),
        modalidade: p.modalidade.trim() || "Pregão Eletrônico",
        requisitante: p.requisitante.trim() || ws?.ator || "Requisitante",
        etapaAtual: 1,
        prazoDias: 15,
        valorEstimado: 0,
        criadoEm: agora,
        atualizadoEm: agora,
      };
      if (ws) {
        const ev = await criarEventoTrilha(ws.trilha, {
          processoId: novo.id,
          ator: ws.ator,
          perfil: ws.perfil,
          acao: "Processo criado",
          detalhe: `${novo.numero} — ${novo.objeto}`,
        });
        persistir({
          ...ws,
          processos: [novo, ...ws.processos],
          processoAtivoId: novo.id,
          trilha: [...ws.trilha, ev],
        });
      }
      return novo;
    },
    [ws, persistir],
  );

  const salvarVersaoArtefato = useCallback(
    async (params: {
      processoId: string;
      resultado: ResultadoGeracao;
      status: "rascunho" | "revisado" | "assinado";
      acao: string;
      detalhe: string;
    }) => {
      const base = ws ?? (await carregarWorkspace());
      const existentes = base.versoes.filter((v) => v.processoId === params.processoId && v.tipo === params.resultado.tipo);
      const proxNum = existentes.reduce((m, v) => Math.max(m, v.versao), 0) + 1;
      const textoPlano = serializarResultadoParaTexto(params.resultado);
      const hash = await sha256(textoPlano);
      const resultadoComHash: ResultadoGeracao = { ...params.resultado, hash };

      const versao: VersaoArtefato = {
        id: `ver-${params.resultado.tipo}-${Date.now()}`,
        processoId: params.processoId,
        tipo: params.resultado.tipo,
        versao: proxNum,
        status: params.status,
        autor: base.ator,
        perfil: base.perfil,
        criadoEm: new Date().toISOString(),
        hash,
        textoPlano,
        resultado: resultadoComHash,
      };

      const mapaEtapa: Record<TipoArtefato, number> = {
        dfd: 1,
        pca: 1,
        etp: 3,
        riscos: 4,
        tr: 5,
        parecer: 6,
        edital: 7,
        fiscalizacao: 9,
      };

      const processos = base.processos.map((pr) =>
        pr.id === params.processoId
          ? {
              ...pr,
              etapaAtual: Math.max(pr.etapaAtual, mapaEtapa[params.resultado.tipo]),
              atualizadoEm: new Date().toISOString(),
            }
          : pr,
      );

      const ev = await criarEventoTrilha(base.trilha, {
        processoId: params.processoId,
        ator: base.ator,
        perfil: base.perfil,
        acao: `${params.acao} (${params.resultado.tipo.toUpperCase()} v${proxNum})`,
        detalhe: params.detalhe,
        hashConteudo: hash,
      });

      persistir({
        ...base,
        processos,
        versoes: [versao, ...base.versoes],
        trilha: [...base.trilha, ev],
      });
      return versao;
    },
    [ws, persistir],
  );

  const assinarVersao = useCallback(
    async (versaoId: string) => {
      if (!ws) return;
      const alvo = ws.versoes.find((v) => v.id === versaoId);
      if (!alvo) return;
      const versoes = ws.versoes.map((v) => (v.id === versaoId ? { ...v, status: "assinado" as const } : v));
      const ev = await criarEventoTrilha(ws.trilha, {
        processoId: alvo.processoId,
        ator: ws.ator,
        perfil: ws.perfil,
        acao: `Aprovação registrada (${alvo.tipo.toUpperCase()} v${alvo.versao})`,
        detalhe: `Assinatura vinculada ao hash ${alvo.hash.slice(0, 16)}… (em produção: ICP-Brasil / gov.br).`,
        hashConteudo: alvo.hash,
      });
      persistir({ ...ws, versoes, trilha: [...ws.trilha, ev] });
    },
    [ws, persistir],
  );

  const salvarPesquisaNoProcesso = useCallback(
    async (processoId: string, pesquisa: PesquisaSalva) => {
      if (!ws) return;
      const hash = await sha256(pesquisa.memoriaMarkdown);
      const processos = ws.processos.map((p) =>
        p.id === processoId
          ? {
              ...p,
              valorEstimado: pesquisa.resumo.valorEstimadoTotal,
              etapaAtual: Math.max(p.etapaAtual, 2),
              atualizadoEm: new Date().toISOString(),
              pesquisaPreco: pesquisa,
            }
          : p,
      );
      const ev = await criarEventoTrilha(ws.trilha, {
        processoId,
        ator: ws.ator,
        perfil: ws.perfil,
        acao: "Pesquisa de preços salva (art. 23)",
        detalhe: `${pesquisa.objeto}: ${pesquisa.resumo.validas} cotações válidas, referência ${pesquisa.resumo.valorReferencia.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`,
        hashConteudo: hash,
      });
      persistir({ ...ws, processos, trilha: [...ws.trilha, ev] });
    },
    [ws, persistir],
  );

  const enviarParaGerador = useCallback(
    (dados: Record<string, string>, tipo?: TipoArtefato, processoId?: string) => {
      if (!ws) return;
      persistir({
        ...ws,
        processoAtivoId: processoId ?? ws.processoAtivoId,
        rascunhoPrePreenchido: { processoId: processoId ?? ws.processoAtivoId, tipo, dados },
      });
    },
    [ws, persistir],
  );

  const registrarEventoFiscal = useCallback(
    async (contratoId: string, evento: Omit<EventoFiscal, "id" | "evidenciaHash" | "autor">, arquivoTexto?: string) => {
      if (!ws) return;
      const hashEv = (await sha256(`${evento.data}|${evento.tipo}|${evento.descricao}|${arquivoTexto ?? ""}`)).slice(0, 16);
      const novoEv: EventoFiscal = {
        ...evento,
        id: `df-${Date.now()}`,
        evidenciaHash: hashEv,
        autor: ws.ator,
      };
      const contratos = ws.contratos.map((c) => (c.id === contratoId ? { ...c, diario: [novoEv, ...c.diario] } : c));
      const ctr = ws.contratos.find((c) => c.id === contratoId);
      const ev = await criarEventoTrilha(ws.trilha, {
        processoId: ws.processoAtivoId,
        ator: ws.ator,
        perfil: ws.perfil,
        acao: `Diário do fiscal (${ctr?.numero ?? contratoId})`,
        detalhe: `[${evento.tipo}] ${evento.descricao}`,
        hashConteudo: hashEv,
      });
      persistir({ ...ws, contratos, trilha: [...ws.trilha, ev] });
    },
    [ws, persistir],
  );

  const criarContrato = useCallback(
    async (c: Omit<Contrato, "id" | "diario">) => {
      if (!ws) return;
      const novo: Contrato = { ...c, id: `ctr-${Date.now()}`, diario: [] };
      const ev = await criarEventoTrilha(ws.trilha, {
        processoId: ws.processoAtivoId,
        ator: ws.ator,
        perfil: ws.perfil,
        acao: `Contrato cadastrado (${novo.numero})`,
        detalhe: `${novo.objeto} — ${novo.contratada}`,
      });
      persistir({ ...ws, contratos: [novo, ...ws.contratos], trilha: [...ws.trilha, ev] });
    },
    [ws, persistir],
  );

  const restaurarDemonstracao = useCallback(async () => {
    const novo = await resetarWorkspace();
    setWs(novo);
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        ws,
        carregado: !!ws,
        podeEditar,
        podeAssinar,
        definirPerfil,
        definirProcessoAtivo,
        criarProcesso,
        salvarVersaoArtefato,
        assinarVersao,
        salvarPesquisaNoProcesso,
        enviarParaGerador,
        registrarEventoFiscal,
        criarContrato,
        registrarNaTrilha,
        restaurarDemonstracao,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace deve ser usado dentro de WorkspaceProvider");
  return ctx;
}

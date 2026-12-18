"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { Artefato, TipoArtefato } from "@/lib/artefatos";
import type { Dispositivo } from "@/lib/corpus";
import type { ResultadoGeracao } from "@/lib/gerar";
import type { ParagrafoVerificado } from "@/lib/citacoes";
import { sha256 } from "@/lib/integridade";
import { serializarResultadoParaTexto } from "@/lib/armazenamento";
import {
  TIPOS_CONTRATACAO,
  obterInfoTipoContratacao,
  sugerirTipoContratacao,
  type TipoContratacao,
} from "@/lib/tr-escolha";
import { useWorkspace } from "../workspace-provider";
import {
  baixar,
  exportarParaDocx,
  MIME_DOCX,
  obterModeloPge,
  paraMarkdown,
  type MetadadosExportacaoDocx,
} from "./exportar";

type Campo = { id: string; rotulo: string; exemplo: string };
type Modelo = { id: string; nome: string };

type Props = {
  artefatos: Artefato[];
  trPorTipo: Record<TipoContratacao, Artefato>;
  campos: Campo[];
  modelos: Modelo[];
};

const CHAVE_RASCUNHO = "contrata:rascunho";

const MODELOS_PGE_ATALHO: { tipo: TipoArtefato; sigla: string; nome: string; resumo: string }[] = [
  { tipo: "dfd", sigla: "DFD", nome: "Formalização da Demanda", resumo: "Início do processo e PCA" },
  { tipo: "etp", sigla: "ETP", nome: "Estudo Técnico Preliminar", resumo: "Viabilidade (art. 18, § 1º)" },
  { tipo: "riscos", sigla: "Riscos", nome: "Análise de Riscos", resumo: "Probabilidade, impacto e mitigação" },
  { tipo: "tr", sigla: "TR", nome: "Termo de Referência", resumo: "5 modelos oficiais da PGE" },
];

const OUTROS_ARTEFATOS: TipoArtefato[] = ["pca", "edital", "parecer", "fiscalizacao"];

const EXEMPLOS_RAPIDOS: {
  id: string;
  rotulo: string;
  contratacao: TipoContratacao;
  dados: Record<string, string>;
}[] = [
  {
    id: "bens",
    rotulo: "Papel A4 (Bens)",
    contratacao: "bens_comuns",
    dados: {
      orgao: "Imprensa Oficial do Estado do Pará (IOEPA)",
      objeto: "Aquisição de papel offset 75 g/m², formato A4",
      necessidade: "Impressão do Diário Oficial e publicações institucionais contínuas.",
      quantidade: "22.080 resmas em 12 meses (média de 1.840/mês)",
      valor: "R$ 28,40 por resma (mediana no Compras.gov.br / PA)",
      pca: "PCA 2027, item 37",
      prazo: "Entregas mensais a partir de março de 2027",
      local: "Belém/PA, almoxarifado central",
      contexto: "Contrato vigente encerra em fevereiro de 2027.",
    },
  },
  {
    id: "servicos",
    rotulo: "Manutenção (Serviços)",
    contratacao: "servicos_comuns",
    dados: {
      orgao: "Secretaria de Administração",
      objeto: "Serviço de manutenção preventiva e corretiva de climatizadores",
      necessidade: "Manter condições adequadas de funcionamento nas unidades administrativas.",
      quantidade: "48 atendimentos anuais programados e chamados sob demanda",
      valor: "R$ 84.000,00 anuais estimados em pesquisa de preços",
      pca: "PCA 2027, item 19",
      prazo: "Início em até 10 dias após assinatura",
      local: "Belém/PA e região metropolitana",
      contexto: "Serviço sem dedicação exclusiva de mão de obra.",
    },
  },
  {
    id: "engenharia",
    rotulo: "Reforma (Engenharia)",
    contratacao: "engenharia",
    dados: {
      orgao: "Secretaria Estadual de Educação",
      objeto: "Obra de reforma da cobertura e adequação da rede elétrica do prédio sede",
      necessidade: "Corrigir infiltrações e modernizar instalações fora da norma vigente.",
      quantidade: "1.420 m² de cobertura e quadro geral completo",
      valor: "R$ 490.000,00 com base em planilha SINAPI/SEDOP",
      pca: "PCA 2027, item 52",
      prazo: "Execução em 120 dias corridos",
      local: "Santarém/PA",
      contexto: "Projeto básico e ART emitidos pela equipe de engenharia.",
    },
  },
  {
    id: "locacao",
    rotulo: "Locação de Sede",
    contratacao: "locacao_imovel",
    dados: {
      orgao: "Agência Regional de Regulação",
      objeto: "Locação de imóvel comercial para funcionamento da sede administrativa regional",
      necessidade: "Imóvel próprio indisponível no município para atendimento ao público.",
      quantidade: "1 imóvel com mínimo de 350 m² pelo período de 24 meses",
      valor: "R$ 9.500,00 mensais conforme laudo de avaliação",
      pca: "PCA 2027, item 8",
      prazo: "Ocupação imediata após assinatura",
      local: "Marabá/PA",
      contexto: "Inexigibilidade com fundamento no art. 74, V, da Lei 14.133/2021.",
    },
  },
  {
    id: "vigilancia",
    rotulo: "Vigilância (Mão de Obra)",
    contratacao: "dedicacao_exclusiva",
    dados: {
      orgao: "Fundação Cultural",
      objeto: "Contratação de serviços terceirizados de vigilância patrimonial com dedicação exclusiva de mão de obra",
      necessidade: "Garantir segurança contínua 24h do acervo e dos servidores.",
      quantidade: "4 postos 12x36 diurnos e noturnos",
      valor: "R$ 312.000,00 anuais conforme convenção coletiva vigente",
      pca: "PCA 2027, item 14",
      prazo: "Vigência inicial de 12 meses prorrogáveis",
      local: "Belém/PA",
      contexto: "Exige planilha de custos e formação de preços por posto.",
    },
  },
];

export default function Gerador({ artefatos, trPorTipo, campos, modelos }: Props) {
  const params = useSearchParams();
  const { ws, podeEditar, podeAssinar, definirProcessoAtivo, salvarVersaoArtefato, assinarVersao } = useWorkspace();

  const inicial = (params.get("tipo") as TipoArtefato) || "etp";
  const contratacaoUrl = params.get("contratacao") as TipoContratacao | null;
  const contratacaoUrlValida = contratacaoUrl && TIPOS_CONTRATACAO.some((t) => t.id === contratacaoUrl);

  const [tipo, setTipo] = useState<TipoArtefato>(artefatos.some((a) => a.tipo === inicial) ? inicial : "etp");
  const [tipoContratacao, setTipoContratacao] = useState<TipoContratacao>(
    contratacaoUrlValida ? contratacaoUrl : "bens_comuns",
  );
  const [contratacaoConfirmada, setContratacaoConfirmada] = useState(Boolean(contratacaoUrlValida));
  const [modelo, setModelo] = useState(modelos[0].id);
  const [dados, setDados] = useState<Record<string, string>>({});
  const [metadados, setMetadados] = useState<MetadadosExportacaoDocx>({ cidadeData: "Belém/PA" });
  const [carregando, setCarregando] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [avisoSalvo, setAvisoSalvo] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoGeracao | null>(null);
  const [versaoSalvaId, setVersaoSalvaId] = useState<string | null>(null);
  const [revisadas, setRevisadas] = useState<Record<string, boolean>>({});
  const [fonteAberta, setFonteAberta] = useState<string | null>(null);
  const [editandoSecao, setEditandoSecao] = useState<string | null>(null);
  const [textoEdicao, setTextoEdicao] = useState("");

  const sugestaoTr = useMemo(
    () => sugerirTipoContratacao(dados.objeto ?? "", dados.contexto ?? ""),
    [dados.objeto, dados.contexto],
  );

  const tipoContratacaoEfetivo = tipo === "tr" && !contratacaoConfirmada ? sugestaoTr.tipo : tipoContratacao;

  const art = useMemo(() => {
    if (tipo === "tr") return trPorTipo[tipoContratacaoEfetivo] ?? artefatos.find((a) => a.tipo === "tr")!;
    return artefatos.find((a) => a.tipo === tipo)!;
  }, [artefatos, trPorTipo, tipo, tipoContratacaoEfetivo]);

  const processoAtivoId = ws?.processoAtivoId ?? "";

  useEffect(() => {
    const t = params.get("tipo") as TipoArtefato | null;
    if (t && artefatos.some((a) => a.tipo === t)) setTipo(t);
    const c = params.get("contratacao") as TipoContratacao | null;
    if (c && TIPOS_CONTRATACAO.some((item) => item.id === c)) {
      setTipoContratacao(c);
      setContratacaoConfirmada(true);
    }
  }, [params, artefatos]);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE_RASCUNHO);
      if (salvo) setDados(JSON.parse(salvo));
    } catch {}
  }, []);

  useEffect(() => {
    if (ws?.rascunhoPrePreenchido) {
      setDados((prev) => ({ ...prev, ...ws.rascunhoPrePreenchido!.dados }));
      if (ws.rascunhoPrePreenchido.tipo) setTipo(ws.rascunhoPrePreenchido.tipo);
    }
  }, [ws?.rascunhoPrePreenchido]);

  useEffect(() => {
    localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(dados));
  }, [dados]);

  const versoesExistentes = useMemo(() => {
    if (!ws || !processoAtivoId) return [];
    return ws.versoes.filter((v) => v.processoId === processoAtivoId && v.tipo === tipo);
  }, [ws, processoAtivoId, tipo]);

  function trocarTipo(novoTipo: TipoArtefato) {
    setTipo(novoTipo);
    setResultado(null);
    setVersaoSalvaId(null);
    setErro(null);
    setAvisoSalvo(null);
  }

  function aplicarExemplo(ex: (typeof EXEMPLOS_RAPIDOS)[number]) {
    setDados(ex.dados);
    if (tipo === "tr") {
      setTipoContratacao(ex.contratacao);
      setContratacaoConfirmada(true);
    }
    setErro(null);
  }

  async function gerar() {
    if (!podeEditar) return;
    setCarregando(true);
    setErro(null);
    setAvisoSalvo(null);
    setResultado(null);
    setVersaoSalvaId(null);
    setRevisadas({});
    try {
      const r = await fetch("/api/gerar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          tipo,
          ...(tipo === "tr" ? { tipoContratacao: tipoContratacaoEfetivo } : {}),
          modelo,
          dados,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro ?? "Falha ao gerar.");
      setResultado(j);
      if (processoAtivoId) {
        const salva = await salvarVersaoArtefato({
          processoId: processoAtivoId,
          resultado: j,
          status: "rascunho",
          acao: "Artefato gerado por IA",
          detalhe: `${art.sigla} gerado com ${j.relatorio.coberturaPercentual}% de cobertura verificada.`,
        });
        setVersaoSalvaId(salva.id);
        setAvisoSalvo(`Salvo como ${art.sigla} v${salva.versao} no histórico do processo.`);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setCarregando(false);
    }
  }

  function carregarUltimaVersao() {
    const ultima = versoesExistentes[0];
    if (!ultima) return;
    setResultado(ultima.resultado);
    setVersaoSalvaId(ultima.id);
    setErro(null);
    setAvisoSalvo(`Carregada versão ${ultima.versao} (${ultima.status}) do processo.`);
    if (ultima.status !== "rascunho") {
      const rev: Record<string, boolean> = {};
      for (const s of art.secoes) rev[s.id] = true;
      setRevisadas(rev);
    } else {
      setRevisadas({});
    }
  }

  function iniciarEdicao(secaoId: string) {
    if (!resultado || !podeEditar) return;
    const sec = resultado.secoes.find((s) => s.id === secaoId);
    setEditandoSecao(secaoId);
    setTextoEdicao((sec?.paragrafos ?? []).map((p) => p.texto).join("\n\n"));
  }

  async function salvarEdicaoSecao(secaoId: string) {
    if (!resultado) return;
    const novosParagrafos: ParagrafoVerificado[] = textoEdicao
      .split(/\n{2,}/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((texto, idx) => {
        const antigo = resultado.secoes.find((s) => s.id === secaoId)?.paragrafos[idx];
        return {
          texto,
          fontes: antigo?.fontes ?? [],
          descartadas: [],
          status: antigo?.status ?? "sem_fonte",
        };
      });

    const secoesAtualizadas = resultado.secoes.map((s) =>
      s.id === secaoId ? { ...s, paragrafos: novosParagrafos } : s,
    );
    const todos = secoesAtualizadas.flatMap((s) => s.paragrafos);
    const semFonte = todos.filter((p) => p.status === "sem_fonte").length;
    const atualizado: ResultadoGeracao = {
      ...resultado,
      secoes: secoesAtualizadas,
      relatorio: {
        ...resultado.relatorio,
        totalParagrafos: todos.length,
        semFonte,
        coberturaPercentual: todos.length ? Math.round(((todos.length - semFonte) / todos.length) * 100) : 0,
      },
    };
    atualizado.hash = await sha256(serializarResultadoParaTexto(atualizado));
    setResultado(atualizado);
    setEditandoSecao(null);

    if (processoAtivoId) {
      const todasOk = art.secoes.every((s) => revisadas[s.id]);
      const salva = await salvarVersaoArtefato({
        processoId: processoAtivoId,
        resultado: atualizado,
        status: todasOk ? "revisado" : "rascunho",
        acao: "Seção editada manualmente",
        detalhe: `Seção ${secaoId} atualizada por ${ws?.ator ?? "usuário"}.`,
      });
      setVersaoSalvaId(salva.id);
      setAvisoSalvo(`Nova versão ${art.sigla} v${salva.versao} gravada na trilha.`);
    }
  }

  async function registrarAssinatura() {
    if (!resultado || !podeAssinar) return;
    let alvoId = versaoSalvaId;
    if (!alvoId && processoAtivoId) {
      const salva = await salvarVersaoArtefato({
        processoId: processoAtivoId,
        resultado,
        status: "revisado",
        acao: "Versão consolidada para aprovação",
        detalhe: `Consolidação prévia à assinatura de ${art.sigla}.`,
      });
      alvoId = salva.id;
      setVersaoSalvaId(salva.id);
    }
    if (alvoId) {
      await assinarVersao(alvoId);
      setAvisoSalvo("Aprovação registrada com hash SHA-256 na trilha de auditoria.");
    }
  }

  const dispositivos: Record<string, Dispositivo> = resultado?.citados ?? {};
  const totalSecoes = art.secoes.length;
  const qtdRevisadas = art.secoes.filter((s) => revisadas[s.id]).length;
  const todasRevisadas = resultado ? qtdRevisadas === totalSecoes : false;
  const orgao = dados.orgao ?? "";
  const modeloPge = obterModeloPge(tipo, tipoContratacaoEfetivo);
  const infoContratacao = obterInfoTipoContratacao(tipoContratacaoEfetivo);
  const camposExtras = campos.filter((c) => !["objeto", "orgao", "necessidade", "quantidade", "valor"].includes(c.id));

  async function baixarWordPge(comResultado: boolean) {
    if (!modeloPge) return;
    if (comResultado && !resultado) return;
    setExportando(true);
    setErro(null);
    try {
      const blob = await exportarParaDocx({
        modelo: modeloPge,
        ...(comResultado && resultado ? { resultado } : {}),
        dados,
        orgao,
        metadados,
      });
      baixar(comResultado ? `${modeloPge}.docx` : `${modeloPge}-modelo.docx`, blob, MIME_DOCX);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setExportando(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-marinho">Criar documento de licitação</h1>
          <p className="mt-0.5 text-sm text-tinta-2">
            Escolha o modelo oficial da PGE, informe o objeto e gere o texto com IA ou baixe o Word preenchido.
          </p>
        </div>
        {versoesExistentes.length > 0 && (
          <button
            type="button"
            onClick={carregarUltimaVersao}
            className="no-print rounded-md border border-linha bg-white px-3.5 py-2 text-xs font-semibold text-marinho hover:border-rio"
          >
            Abrir {art.sigla} v{versoesExistentes[0].versao} salvo
          </button>
        )}
      </header>

      {/* Passo 1: Escolha simples do modelo */}
      <section className="no-print rounded-xl border border-linha bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-marinho text-xs font-bold text-white">
              1
            </span>
            <h2 className="text-[15px] font-bold text-marinho">Escolha o modelo oficial da PGE</h2>
          </div>

          <label className="flex items-center gap-2 text-xs text-tinta-2">
            <span>Outros documentos:</span>
            <select
              aria-label="Outros artefatos da Lei 14.133"
              value={OUTROS_ARTEFATOS.includes(tipo) ? tipo : ""}
              onChange={(e) => {
                if (e.target.value) trocarTipo(e.target.value as TipoArtefato);
              }}
              className="rounded-md border border-linha bg-fundo px-2.5 py-1 text-xs font-medium text-marinho"
            >
              <option value="">Selecionar…</option>
              {artefatos
                .filter((a) => OUTROS_ARTEFATOS.includes(a.tipo))
                .map((a) => (
                  <option key={a.tipo} value={a.tipo}>
                    {a.sigla} — {a.nome}
                  </option>
                ))}
            </select>
          </label>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {MODELOS_PGE_ATALHO.map((m) => {
            const ativo = tipo === m.tipo;
            return (
              <button
                key={m.tipo}
                type="button"
                onClick={() => trocarTipo(m.tipo)}
                className={`rounded-lg border p-3.5 text-left transition-colors ${
                  ativo
                    ? "border-rio bg-rio-claro/60 text-marinho ring-1 ring-rio"
                    : "border-linha bg-fundo/50 text-tinta-2 hover:border-rio hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-marinho">{m.sigla}</span>
                  <span className="text-[11px] font-medium text-rio-escuro">Word PGE</span>
                </div>
                <div className="mt-1 text-[13px] font-semibold text-marinho">{m.nome}</div>
                <div className="mt-0.5 text-xs text-tinta-2">{m.resumo}</div>
              </button>
            );
          })}
        </div>

        {tipo === "tr" && (
          <div className="mt-4 border-t border-linha pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-marinho">
                Qual tipo de Termo de Referência?{" "}
                <span className="font-normal text-tinta-2">({sugestaoTr.justificativa})</span>
              </span>
              {contratacaoConfirmada && (
                <button
                  type="button"
                  onClick={() => {
                    setContratacaoConfirmada(false);
                    setResultado(null);
                  }}
                  className="text-xs font-medium text-rio-escuro hover:underline"
                >
                  Voltar à escolha automática
                </button>
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {TIPOS_CONTRATACAO.map((t) => {
                const ativo = tipoContratacaoEfetivo === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTipoContratacao(t.id);
                      setContratacaoConfirmada(true);
                      setResultado(null);
                      setVersaoSalvaId(null);
                    }}
                    className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      ativo
                        ? "border-rio bg-marinho text-white"
                        : "border-linha bg-white text-marinho hover:border-rio"
                    }`}
                  >
                    {t.rotulo}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11.5px] text-mudo">Modelo selecionado: {infoContratacao.arquivoModelo}</p>
          </div>
        )}
      </section>

      {/* Passo 2: Formulário enxuto + presets */}
      <section className="no-print rounded-xl border border-linha bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-marinho text-xs font-bold text-white">
              2
            </span>
            <h2 className="text-[15px] font-bold text-marinho">Informe os dados essenciais</h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-mudo">Exemplos:</span>
            {EXEMPLOS_RAPIDOS.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => aplicarExemplo(ex)}
                className="rounded-md border border-linha bg-fundo px-2.5 py-1 text-[11.5px] font-medium text-marinho hover:border-rio hover:bg-white"
              >
                {ex.rotulo}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block text-xs font-semibold text-marinho md:col-span-2">
            O que será contratado? (Objeto)
            <input
              type="text"
              value={dados.objeto ?? ""}
              placeholder="Ex.: Aquisição de papel A4 75g, reforma da cobertura, vigilância patrimonial..."
              onChange={(e) => setDados({ ...dados, objeto: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-linha px-3 py-2 text-sm font-normal focus:border-rio focus:outline-none"
            />
          </label>

          <label className="block text-xs font-semibold text-marinho">
            Órgão ou unidade demandante
            <input
              type="text"
              value={dados.orgao ?? ""}
              placeholder="Ex.: Imprensa Oficial do Estado do Pará (IOEPA)"
              onChange={(e) => setDados({ ...dados, orgao: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-linha px-3 py-2 text-sm font-normal focus:border-rio focus:outline-none"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-marinho">
              Quantidade / escopo
              <input
                type="text"
                value={dados.quantidade ?? ""}
                placeholder="Ex.: 22.080 resmas (12 meses)"
                onChange={(e) => setDados({ ...dados, quantidade: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-linha px-3 py-2 text-sm font-normal focus:border-rio focus:outline-none"
              />
            </label>
            <label className="block text-xs font-semibold text-marinho">
              <span className="flex items-center justify-between">
                <span>Valor estimado</span>
                <Link href="/precos" className="font-medium text-rio-escuro hover:underline">
                  Buscar preço
                </Link>
              </span>
              <input
                type="text"
                value={dados.valor ?? ""}
                placeholder="Ex.: R$ 28,40 por unidade"
                onChange={(e) => setDados({ ...dados, valor: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-linha px-3 py-2 text-sm font-normal focus:border-rio focus:outline-none"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-marinho md:col-span-2">
            Por que o órgão precisa contratar? (Necessidade e contexto principal)
            <textarea
              rows={2}
              value={dados.necessidade ?? ""}
              placeholder="Explique em poucas linhas o problema a resolver e o objetivo da compra..."
              onChange={(e) => setDados({ ...dados, necessidade: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-linha px-3 py-2 text-sm font-normal focus:border-rio focus:outline-none"
            />
          </label>
        </div>

        <details className="rounded-lg border border-linha bg-fundo/60 p-3 text-xs">
          <summary className="cursor-pointer font-semibold text-marinho">
            Mais detalhes opcionais (prazo, local, PCA, processo, cabeçalho e assinatura do Word)
          </summary>

          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {camposExtras.map((c) => (
              <label key={c.id} className="block font-medium text-tinta-2">
                {c.rotulo}
                <input
                  type="text"
                  value={dados[c.id] ?? ""}
                  placeholder={c.exemplo}
                  onChange={(e) => setDados({ ...dados, [c.id]: e.target.value })}
                  className="mt-1 w-full rounded-md border border-linha bg-white px-2.5 py-1.5 text-xs text-marinho"
                />
              </label>
            ))}

            {ws && (
              <label className="block font-medium text-tinta-2">
                Processo vinculado
                <select
                  value={processoAtivoId}
                  onChange={(e) => definirProcessoAtivo(e.target.value)}
                  className="mt-1 w-full rounded-md border border-linha bg-white px-2.5 py-1.5 text-xs text-marinho"
                >
                  {ws.processos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.numero} — {p.objeto.slice(0, 40)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block font-medium text-tinta-2">
              Motor de IA
              <select
                value={modelo}
                onChange={(e) => setModelo(e.target.value)}
                className="mt-1 w-full rounded-md border border-linha bg-white px-2.5 py-1.5 text-xs text-marinho"
              >
                {modelos.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </label>

            {modeloPge && (
              <div className="grid gap-2 sm:grid-cols-3 md:col-span-2 border-t border-linha pt-3">
                <input
                  type="text"
                  placeholder="Nº do PAE"
                  value={metadados.pae ?? ""}
                  onChange={(e) => setMetadados({ ...metadados, pae: e.target.value })}
                  className="rounded-md border border-linha bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Nº do Memorando / ETP"
                  value={metadados.memorando ?? ""}
                  onChange={(e) =>
                    setMetadados({ ...metadados, memorando: e.target.value, numeroDocumento: e.target.value })
                  }
                  className="rounded-md border border-linha bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Cidade e data"
                  value={metadados.cidadeData ?? ""}
                  onChange={(e) => setMetadados({ ...metadados, cidadeData: e.target.value })}
                  className="rounded-md border border-linha bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Servidor responsável"
                  value={metadados.servidor ?? ""}
                  onChange={(e) => setMetadados({ ...metadados, servidor: e.target.value })}
                  className="rounded-md border border-linha bg-white px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Cargo e matrícula"
                  value={metadados.cargoMatricula ?? ""}
                  onChange={(e) => setMetadados({ ...metadados, cargoMatricula: e.target.value })}
                  className="rounded-md border border-linha bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
                />
              </div>
            )}
          </div>
        </details>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-linha pt-4">
          <p className="text-xs text-mudo">
            {!podeEditar
              ? `Perfil atual (${ws?.perfil}) está em modo somente leitura.`
              : "Evite dados pessoais. Tudo o que preencher entra como fonte verificada."}
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            {modeloPge && (
              <button
                type="button"
                disabled={exportando}
                onClick={() => baixarWordPge(false)}
                className="rounded-md border border-linha bg-white px-4 py-2.5 text-sm font-semibold text-marinho hover:border-rio disabled:opacity-40"
              >
                {exportando ? "Gerando .docx…" : "Baixar Word PGE (.docx) direto"}
              </button>
            )}
            <button
              type="button"
              disabled={!podeEditar || carregando || !(dados.objeto ?? "").trim()}
              onClick={gerar}
              className="rounded-md bg-rio px-5 py-2.5 text-sm font-semibold text-white hover:bg-rio-escuro disabled:opacity-40"
            >
              {carregando ? "Gerando minuta com IA…" : `Gerar ${art.sigla} completo com IA`}
            </button>
          </div>
        </div>
      </section>

      {erro && (
        <div className="no-print rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <p className="font-medium">{erro}</p>
          <div className="mt-2.5 flex flex-wrap gap-3">
            {modeloPge && (
              <button
                type="button"
                disabled={exportando}
                onClick={() => baixarWordPge(false)}
                className="rounded-md bg-marinho px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-marinho-2"
              >
                Baixar modelo PGE (.docx) preenchido sem IA
              </button>
            )}
            {versoesExistentes.length > 0 && (
              <button type="button" onClick={carregarUltimaVersao} className="text-xs font-semibold underline">
                Abrir versão salva no processo
              </button>
            )}
          </div>
        </div>
      )}

      {avisoSalvo && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rio/30 bg-rio-claro px-4 py-2.5 text-xs font-medium text-rio-escuro">
          <span>{avisoSalvo}</span>
          <Link href="/auditoria" className="font-semibold underline">
            Ver histórico e versões
          </Link>
        </div>
      )}

      {carregando && !resultado && (
        <div className="rounded-xl border border-linha bg-white p-10 text-center text-sm text-tinta-2">
          Estruturando as seções de {art.nome} e conferindo citações na Lei 14.133/2021…
        </div>
      )}

      {/* Passo 3: Documento gerado + exportação imediata */}
      {resultado && (
        <section className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-linha bg-white p-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-tinta-2">
              <span className="font-bold text-marinho">
                {qtdRevisadas} de {totalSecoes} seções conferidas
              </span>
              <span>
                <strong className="text-marinho">{resultado.relatorio.coberturaPercentual}%</strong> dos parágrafos com
                fonte
              </span>
              {resultado.relatorio.semFonte > 0 && (
                <span className="font-semibold text-alerta-borda">{resultado.relatorio.semFonte} sem fonte</span>
              )}
              {!todasRevisadas && (
                <button
                  type="button"
                  onClick={() => setRevisadas(Object.fromEntries(art.secoes.map((s) => [s.id, true])))}
                  className="font-semibold text-rio-escuro underline"
                >
                  Confirmar revisão de todas
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!modeloPge || exportando}
                onClick={() => baixarWordPge(true)}
                className="rounded-md bg-rio px-4 py-2 text-xs font-semibold text-white hover:bg-rio-escuro disabled:opacity-40"
              >
                {exportando ? "Exportando .docx…" : "Exportar Word (modelo PGE)"}
              </button>
              <button
                type="button"
                onClick={() => baixar(`${art.sigla}.md`, paraMarkdown(art, resultado, orgao, dispositivos), "text/markdown")}
                className="rounded-md border border-linha bg-white px-3 py-2 text-xs font-medium text-marinho hover:border-rio"
              >
                Markdown
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-md border border-linha bg-white px-3 py-2 text-xs font-medium text-marinho hover:border-rio"
              >
                Imprimir / PDF
              </button>
              <button
                type="button"
                disabled={!todasRevisadas || !podeAssinar}
                onClick={registrarAssinatura}
                className="rounded-md bg-marinho px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                Registrar aprovação
              </button>
            </div>
          </div>

          <article className="rounded-xl border border-linha bg-white px-7 py-6 space-y-6 font-serif text-[15px] leading-relaxed">
            <header className="font-sans">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-marinho">{art.nome}</h2>
                <span className="rounded-full bg-alerta px-2.5 py-0.5 text-[11px] font-semibold text-alerta-borda">
                  {todasRevisadas ? "conferido" : "em revisão"}
                </span>
              </div>
              {orgao && <p className="text-sm text-tinta-2">{orgao}</p>}
            </header>

            {art.secoes.map((s) => {
              const sec = resultado.secoes.find((x) => x.id === s.id);
              const emEdicao = editandoSecao === s.id;
              return (
                <div key={s.id} className="border-t border-linha pt-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-sans text-[13.5px] font-bold text-marinho">
                      {s.titulo}
                      {s.obrigatoria && tipo === "etp" && (
                        <span className="ml-2 align-middle rounded bg-rio-claro px-1.5 py-0.5 text-[10.5px] font-medium text-rio-escuro">
                          obrigatório
                        </span>
                      )}
                    </h3>
                    <div className="no-print flex shrink-0 items-center gap-3 font-sans text-xs text-tinta-2">
                      {podeEditar && !emEdicao && (
                        <button type="button" onClick={() => iniciarEdicao(s.id)} className="text-rio-escuro hover:underline">
                          Editar
                        </button>
                      )}
                      <label className="flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={!!revisadas[s.id]}
                          onChange={(e) => setRevisadas({ ...revisadas, [s.id]: e.target.checked })}
                        />
                        Conferido
                      </label>
                    </div>
                  </div>

                  {emEdicao ? (
                    <div className="no-print mt-2 space-y-2 font-sans">
                      <textarea
                        rows={5}
                        value={textoEdicao}
                        onChange={(e) => setTextoEdicao(e.target.value)}
                        className="w-full rounded-md border border-rio px-3 py-2 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => salvarEdicaoSecao(s.id)}
                          className="rounded bg-rio px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Salvar alteração
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditandoSecao(null)}
                          className="rounded border border-linha px-3 py-1.5 text-xs"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {(sec?.paragrafos.length ?? 0) === 0 && (
                        <p className="mt-2 text-sm text-alerta-borda">
                          Seção ainda sem texto. Clique em Editar para preencher ou complemente direto no Word.
                        </p>
                      )}
                      {sec?.paragrafos.map((p, i) => (
                        <Paragrafo
                          key={i}
                          p={p}
                          dispositivos={dispositivos}
                          fatos={resultado.fatos}
                          aberta={fonteAberta}
                          abrir={setFonteAberta}
                        />
                      ))}
                    </>
                  )}
                </div>
              );
            })}

            {resultado.pendencias.length > 0 && (
              <div className="rounded-md border border-alerta-borda bg-alerta p-4 text-sm font-sans">
                <div className="font-semibold text-marinho">Pendências para completar</div>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-tinta-2">
                  {resultado.pendencias.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        </section>
      )}
    </div>
  );
}

function Paragrafo({
  p,
  dispositivos,
  fatos,
  aberta,
  abrir,
}: {
  p: ParagrafoVerificado;
  dispositivos: Record<string, Dispositivo>;
  fatos: ResultadoGeracao["fatos"];
  aberta: string | null;
  abrir: (id: string | null) => void;
}) {
  const semFonte = p.status === "sem_fonte";
  return (
    <div className={`mt-2 rounded-md ${semFonte ? "border-b-2 border-dashed border-alerta-borda bg-alerta px-3 py-2" : ""}`}>
      <p>{p.texto}</p>
      <div className="mt-1 flex flex-wrap gap-1.5 font-sans">
        {semFonte && (
          <span className="text-[11px] font-medium text-alerta-borda">Sem fonte verificada: revisar ou editar</span>
        )}
        {p.fontes.map((f) => {
          const lei = f.startsWith("L14133.");
          const rotulo = lei ? dispositivos[f]?.rotulo.replace("Lei 14.133/2021, ", "") : fatos.find((x) => x.id === f)?.rotulo;
          const chave = `${f}`;
          return (
            <span key={f} className="relative">
              <button
                type="button"
                onClick={() => abrir(aberta === chave ? null : chave)}
                className={`rounded-[5px] px-1.5 py-px text-[11px] ${
                  lei ? "bg-rio-claro text-rio-escuro" : "bg-[#e8efff] text-[#1d4ed8]"
                }`}
              >
                {lei ? `Lei 14.133, ${rotulo ?? f.replace("L14133.", "")}` : `Informado: ${rotulo}`}
              </button>
              {aberta === chave && (
                <span className="absolute left-0 top-6 z-10 block w-80 rounded-md border border-linha bg-white p-3 text-xs text-tinta-2 shadow-lg">
                  {lei ? (
                    <>
                      <b className="block text-marinho">{dispositivos[f]?.rotulo ?? f}</b>
                      <span className="mt-1 block">{dispositivos[f]?.texto ? `“${dispositivos[f]?.texto}”` : "Consulte a aba Base legal."}</span>
                      {dispositivos[f]?.observacao && (
                        <span className="mt-1 block text-alerta-borda">{dispositivos[f]?.observacao}</span>
                      )}
                      {dispositivos[f]?.url && (
                        <a className="mt-2 block text-rio-escuro underline" href={dispositivos[f]?.url} target="_blank" rel="noreferrer">
                          Abrir no Planalto
                        </a>
                      )}
                    </>
                  ) : (
                    <>
                      <b className="block text-marinho">Dado informado: {rotulo}</b>
                      <span className="mt-1 block">{fatos.find((x) => x.id === f)?.valor}</span>
                    </>
                  )}
                </span>
              )}
            </span>
          );
        })}
        {p.descartadas.length > 0 && (
          <span className="text-[11px] text-red-700">Citação descartada: {p.descartadas.join(", ")}</span>
        )}
      </div>
    </div>
  );
}

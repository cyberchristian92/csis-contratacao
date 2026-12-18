// Estrutura de cada artefato do ciclo da Lei 14.133/2021.
// Os artefatos com modelo oficial da PGE (DFD, ETP, Análise de Riscos e os 5 TRs)
// têm suas seções e campos derivados diretamente dos JSONs em data/modelos-pge/*.json.

import { buscarDispositivo } from "@/lib/corpus";
import type { BlocoModelo, ModeloJson, ModeloPge, ModeloPgeTr } from "@/lib/modelos-pge-tipos";
import { modeloPgeParaTipoContratacao, type TipoContratacao } from "@/lib/tr-escolha";

import analiseRiscosRaw from "@/data/modelos-pge/analise-de-riscos.json";
import dfdRaw from "@/data/modelos-pge/documento-de-formalizacao-da-demanda.json";
import etpRaw from "@/data/modelos-pge/estudo-tecnico-preliminar.json";
import trGeralRaw from "@/data/modelos-pge/termo-de-referencia.json";
import trMaoDeObraRaw from "@/data/modelos-pge/termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra.json";
import trLocacaoRaw from "@/data/modelos-pge/termo-de-referencia-locacao-de-imoveis.json";
import trEngenhariaRaw from "@/data/modelos-pge/termo-de-referencia-servicos-de-engenharia.json";

export type CampoModelo = {
  id: string;
  caminhoXml: string;
  secaoId: string;
  subsecao: string;
  rotulo: string;
  textoOriginal: string;
  tipoCampo: "texto" | "checkbox";
};

export type Secao = {
  id: string;
  titulo: string;
  orientacao: string;
  baseLegal: string[];
  obrigatoria?: boolean;
  campos?: CampoModelo[];
};

export type TipoArtefato = "dfd" | "pca" | "etp" | "riscos" | "tr" | "edital" | "parecer" | "fiscalizacao";

export type Artefato = {
  tipo: TipoArtefato;
  nome: string;
  sigla: string;
  fase: "planejamento" | "selecao" | "execucao";
  descricao: string;
  baseLegal: string[];
  modeloPge?: ModeloPge;
  secoes: Secao[];
};

const ETP_OBRIGATORIOS = new Set(["I", "IV", "VI", "VIII", "XIII"]);
const ROMANOS = new Set(["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII"]);

const TITULO_SECAO_13_ETP = "13 – POSICIONAMENTO CONCLUSIVO (art. 18, §1º, XIII, da Lei Federal nº 14.133/21)";

function asModeloJson(raw: unknown): ModeloJson {
  return raw as ModeloJson;
}

function isolarBlocosTrGeral(raw: ModeloJson, parte: "bens" | "servicos"): BlocoModelo[] {
  const idxServicos = raw.blocos.findIndex(
    (b) => b.tipo === "titulo" && b.texto.startsWith("TERMO DE REFERÊNCIA DE SERVIÇOS"),
  );
  if (idxServicos === -1) return raw.blocos;
  return parte === "bens" ? raw.blocos.slice(0, idxServicos) : raw.blocos.slice(idxServicos);
}

function ehMetadadoModelo(texto: string): boolean {
  const t = texto.trim();
  return (
    /^PAE\s+n[º°]/i.test(t) ||
    /^Memorando\s+n[º°]/i.test(t) ||
    /^À\s+\.\.\./.test(t) ||
    /^Cidade\s*\(/i.test(t) ||
    t === "(Assinatura)" ||
    t === "Nome do Servidor" ||
    t === "Cargo e matrícula"
  );
}

function extrairRowColXml(caminhoXml: string): { tbl?: string; tr?: number; tc?: number } {
  const m = caminhoXml.match(/\/w:tbl\[(\d+)\](?:\/w:tr\[(\d+)\](?:\/w:tc\[(\d+)\])?)?/);
  if (!m) return {};
  return {
    tbl: m[1],
    tr: m[2] ? Number(m[2]) : undefined,
    tc: m[3] ? Number(m[3]) : undefined,
  };
}

function ehCelulaCalculadaServidor(modelo: ModeloPge, bloco: BlocoModelo): boolean {
  const { tr, tc } = extrairRowColXml(bloco.caminho_xml);
  if (modelo === "estudo-tecnico-preliminar") {
    // Tabela 6.2: tr[76..80] tc[6] (subtotal) e tr[81] (TOTAL) são calculados no servidor.
    if (tr !== undefined && tr >= 76 && tr <= 80 && tc === 6) return true;
    if (tr === 81) return true;
  }
  if (
    modelo === "termo-de-referencia-bens" ||
    modelo === "termo-de-referencia-servicos" ||
    modelo === "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra" ||
    modelo === "termo-de-referencia-servicos-de-engenharia"
  ) {
    // Tabela de itens (seção 1): tr[4..7] tc[8] (Valor Total) e tr[8] (VALOR GLOBAL ESTIMADO).
    if (tr !== undefined && tr >= 4 && tr <= 7 && tc === 8) return true;
    if (tr === 8) return true;
  }
  if (modelo === "termo-de-referencia-locacao-de-imoveis") {
    // VALOR ANUAL ESTIMADO (tr[8]) é calculado automaticamente (mensal * 12).
    if (tr === 8 && tc === 3) return true;
  }
  return false;
}

function filtrarCorpus(ids: string[]): string[] {
  const unicos: string[] = [];
  for (const id of ids) {
    if (!unicos.includes(id) && buscarDispositivo(id)) {
      unicos.push(id);
    }
  }
  return unicos;
}

function extrairBaseLegalDoTitulo(titulo: string, modelo: ModeloPge): string[] {
  const ids: string[] = [];

  // art. 18, §1º, I..XIII
  const mEtp = titulo.match(/art\.\s*18,\s*§\s*1[º°],\s*([IVX]+)/i);
  if (mEtp && ROMANOS.has(mEtp[1].toUpperCase())) {
    const r = mEtp[1].toUpperCase();
    ids.push(`L14133.art18-p1-${r}`);
    if (r === "II") ids.push("L14133.art18", "L14133.art12-VII");
    if (r === "VI") ids.push("L14133.art23", "L14133.art23-p1");
    if (r === "VIII") ids.push("L14133.art40-V-b", "L14133.art40-p2", "L14133.art40-p3");
  }

  // art. 18, III
  if (/art\.\s*18,\s*III\b/i.test(titulo)) {
    ids.push("L14133.art18-III");
  }

  // art. 6°, XXIII, <alíneas>
  const mTr = titulo.match(/art\.\s*6[º°],\s*XXIII,\s*([a-j](?:\s*(?:,|e)\s*[a-j])*)/i);
  if (mTr) {
    const alineas = mTr[1].match(/[a-j]/gi) ?? [];
    for (const a of alineas) {
      ids.push(`L14133.art6-XXIII-${a.toLowerCase()}`);
    }
  }

  // art. 40
  if (/art\.\s*40,\s*§§?\s*2[º°]\s*e\s*3[º°]/i.test(titulo)) {
    ids.push("L14133.art40-p2", "L14133.art40-p3");
  }
  const mArt40p1 = titulo.match(/art\.\s*40,\s*§\s*1[º°],\s*([IVX]+(?:\s*(?:,|e)\s*[IVX]+)*)/i);
  if (mArt40p1) {
    const roms = mArt40p1[1].match(/[IVX]+/gi) ?? [];
    for (const r of roms) {
      ids.push(`L14133.art40-p1-${r.toUpperCase()}`);
    }
  }
  if (/art\.?\s*40,\s*V,\s*b/i.test(titulo)) {
    ids.push("L14133.art40-V-b");
  }

  // art. 44 / art. 47
  if (/\b44\b/.test(titulo) && /arts?\.\s*18.*44/i.test(titulo)) {
    ids.push("L14133.art44");
  }
  if (/\b47,\s*II\b/i.test(titulo)) {
    ids.push("L14133.art47-II");
    if (/47,\s*II\s*e\s*§\s*1[º°]/i.test(titulo)) {
      ids.push("L14133.art47-p1");
    }
  }

  if (modelo === "termo-de-referencia-locacao-de-imoveis" && /^4\s*-/.test(titulo.trim())) {
    ids.push("L14133.art74-V");
  }

  return filtrarCorpus(ids);
}

function extrairNumeroSecaoTitulo(titulo: string): string | null {
  const m = titulo.trim().match(/^(\d+)(?:\.\d+)?\s*[–-]/);
  return m ? m[1] : null;
}

function extrairRomanoEtp(titulo: string): string | null {
  const m = titulo.match(/art\.\s*18,\s*§\s*1[º°],\s*([IVX]+)/i);
  return m ? m[1].toUpperCase() : null;
}

type EstadoSecaoAcumulador = {
  id: string;
  titulo: string;
  subsecoes: string[];
  notas: string[];
  baseLegal: string[];
  obrigatoria?: boolean;
  campos: CampoModelo[];
};

function montarOrientacao(subsecoes: string[], notas: string[], campos: CampoModelo[]): string {
  const partes: string[] = [];
  if (subsecoes.length > 0) {
    partes.push(`Subseções do modelo: ${subsecoes.join("; ")}.`);
  }
  const notaCurta = notas.find((n) => !/^Nota explicativa:|^Instrução de preenchimento:/i.test(n) && n.length > 10);
  if (notaCurta) {
    partes.push(notaCurta.slice(0, 180));
  }
  if (campos.length > 0) {
    partes.push(`${campos.length} campo(s) preenchível(is) no modelo oficial.`);
  }
  return partes.join(" ") || "Preencher conforme o modelo oficial da PGE.";
}

function derivarSecoesPorTitulosNivel2(modelo: ModeloPge, blocos: BlocoModelo[]): Secao[] {
  const acumuladores: EstadoSecaoAcumulador[] = [];
  let atual: EstadoSecaoAcumulador | null = null;
  let subsecaoAtual = "";
  let campoSeq = 0;

  // Rastreia cabeçalhos e rótulos de linha na tabela para nomear células vazias ou "xxx."
  const textoPorRowCol = new Map<string, string>();
  const cabecalhosTabelaPorCol = new Map<number, string>();
  let ultimoTrCabecalho = -1;

  for (const bloco of blocos) {
    if (bloco.tipo === "titulo" && bloco.nivel === 2) {
      subsecaoAtual = "";
      cabecalhosTabelaPorCol.clear();
      const num = extrairNumeroSecaoTitulo(bloco.texto) ?? String(acumuladores.length + 1);
      const romano = modelo === "estudo-tecnico-preliminar" ? extrairRomanoEtp(bloco.texto) : null;
      const secaoId = modelo === "estudo-tecnico-preliminar" ? `etp-${romano ?? num}` : `tr-${num}`;
      atual = {
        id: secaoId,
        titulo: bloco.texto,
        subsecoes: [],
        notas: [],
        baseLegal: extrairBaseLegalDoTitulo(bloco.texto, modelo),
        obrigatoria: modelo === "estudo-tecnico-preliminar" ? ETP_OBRIGATORIOS.has(romano ?? "") : true,
        campos: [],
      };
      acumuladores.push(atual);
      continue;
    }

    // Caso especial da seção 13 do ETP (tr[113] vazia no .docx original, inicia em 13.1)
    if (
      modelo === "estudo-tecnico-preliminar" &&
      bloco.tipo === "titulo" &&
      bloco.nivel === 3 &&
      bloco.texto.trim().startsWith("13.1") &&
      (!atual || atual.id !== "etp-XIII")
    ) {
      cabecalhosTabelaPorCol.clear();
      atual = {
        id: "etp-XIII",
        titulo: TITULO_SECAO_13_ETP,
        subsecoes: [bloco.texto],
        notas: [],
        baseLegal: filtrarCorpus(["L14133.art18-p1-XIII"]),
        obrigatoria: true,
        campos: [],
      };
      subsecaoAtual = bloco.texto;
      acumuladores.push(atual);
      continue;
    }

    if (!atual) continue;

    if (bloco.tipo === "titulo" && bloco.nivel === 3) {
      subsecaoAtual = bloco.texto;
      atual.subsecoes.push(bloco.texto);
      cabecalhosTabelaPorCol.clear();
      continue;
    }

    const { tr, tc } = extrairRowColXml(bloco.caminho_xml);

    if (bloco.tipo === "texto_fixo") {
      if (tr !== undefined && tc !== undefined) {
        textoPorRowCol.set(`${tr}:${tc}`, bloco.texto);
        if (/^(Lote|Item|Descrição|Código SIMAS|Unidade|Und|Qtd|Quantidade|Valor Unitário|Qual o impacto\?)$/i.test(bloco.texto.trim())) {
          if (ultimoTrCabecalho !== tr) {
            cabecalhosTabelaPorCol.clear();
            ultimoTrCabecalho = tr;
          }
          cabecalhosTabelaPorCol.set(tc, bloco.texto.trim());
        }
      }
      atual.notas.push(bloco.texto);
      continue;
    }

    if (bloco.tipo === "campo") {
      if (ehMetadadoModelo(bloco.texto) || ehCelulaCalculadaServidor(modelo, bloco)) {
        continue;
      }
      campoSeq++;
      const tipoCampo: "texto" | "checkbox" = bloco.texto.trim().startsWith("☐") ? "checkbox" : "texto";

      const rotuloEsquerda = tr !== undefined && tc !== undefined && tc > 1 ? textoPorRowCol.get(`${tr}:${tc - 1}`) : undefined;
      const rotuloLinha = tr !== undefined ? textoPorRowCol.get(`${tr}:2`) ?? textoPorRowCol.get(`${tr}:1`) : undefined;
      const cabecalhoCol = tc !== undefined ? cabecalhosTabelaPorCol.get(tc) : undefined;

      let rotulo = subsecaoAtual || atual.titulo;
      if (cabecalhoCol && rotuloLinha && /^\d+$/.test(rotuloLinha.trim())) {
        rotulo = `${subsecaoAtual || atual.titulo} — Item ${rotuloLinha.trim()} (${cabecalhoCol})`;
      } else if (cabecalhoCol) {
        rotulo = `${subsecaoAtual || atual.titulo} — ${cabecalhoCol}`;
      } else if (rotuloEsquerda && (bloco.texto === "" || bloco.texto === "xxx." || bloco.texto === "R$ 0,00")) {
        rotulo = `${subsecaoAtual || atual.titulo} — ${rotuloEsquerda.replace(/:$/, "")}`;
      } else if (bloco.texto && tipoCampo === "checkbox") {
        rotulo = `${subsecaoAtual || atual.titulo} — ${bloco.texto}`;
      }

      atual.campos.push({
        id: `${atual.id}-c${campoSeq}`,
        caminhoXml: bloco.caminho_xml,
        secaoId: atual.id,
        subsecao: subsecaoAtual || atual.titulo,
        rotulo,
        textoOriginal: bloco.texto,
        tipoCampo,
      });
    }
  }

  return acumuladores.map((a) => ({
    id: a.id,
    titulo: a.titulo,
    orientacao: montarOrientacao(a.subsecoes, a.notas, a.campos),
    baseLegal: a.baseLegal,
    obrigatoria: a.obrigatoria,
    campos: a.campos,
  }));
}

function derivarSecoesDfd(raw: ModeloJson): Secao[] {
  const porCaminho = new Map(raw.blocos.filter((b) => b.tipo === "campo").map((b) => [b.caminho_xml, b]));
  const campo = (secaoId: string, id: string, caminhoXml: string, rotulo: string, tipoCampo: "texto" | "checkbox"): CampoModelo[] => {
    const b = porCaminho.get(caminhoXml);
    if (!b) return [];
    return [
      {
        id,
        caminhoXml,
        secaoId,
        subsecao: rotulo,
        rotulo,
        textoOriginal: b.texto,
        tipoCampo,
      },
    ];
  };

  return [
    {
      id: "dfd-1",
      titulo: "1. Solução / necessidade a ser providenciada",
      orientacao: "Descrever o problema a ser solucionado e a solução pretendida conforme o modelo oficial do DFD.",
      baseLegal: filtrarCorpus(["L14133.art18-I"]),
      obrigatoria: true,
      campos: campo("dfd-1", "dfd-1-c1", "/w:document/w:body/w:p[4]", "Problema / solução pretendida", "texto"),
    },
    {
      id: "dfd-2",
      titulo: "2. Quantitativo necessário e periodicidade",
      orientacao: "Indicar a quantidade estimada e a periodicidade da demanda.",
      baseLegal: filtrarCorpus(["L14133.art40-III"]),
      obrigatoria: true,
      campos: campo("dfd-2", "dfd-2-c1", "/w:document/w:body/w:p[5]", "Quantitativo e periodicidade", "texto"),
    },
    {
      id: "dfd-3",
      titulo: "3. Prazo de aquisição e justificativa",
      orientacao: "Indicar até quando a contratação deve ser concluída e a justificativa do prazo.",
      baseLegal: [],
      obrigatoria: true,
      campos: campo("dfd-3", "dfd-3-c1", "/w:document/w:body/w:p[6]", "Prazo limite e justificativa", "texto"),
    },
    {
      id: "dfd-4",
      titulo: "4. Previsão no Plano de Contratações Anual (PCA)",
      orientacao: "Assinalar a situação da demanda quanto ao Plano de Contratações Anual deste exercício.",
      baseLegal: filtrarCorpus(["L14133.art18", "L14133.art12-VII"]),
      obrigatoria: true,
      campos: [
        ...campo("dfd-4", "dfd-4-c1", "/w:document/w:body/w:p[8]", "Prevista no PCA deste exercício", "checkbox"),
        ...campo("dfd-4", "dfd-4-c2", "/w:document/w:body/w:p[9]", "Não prevista no PCA deste exercício", "checkbox"),
        ...campo("dfd-4", "dfd-4-c3", "/w:document/w:body/w:p[10]", "Ainda não há PCA aprovado para este exercício", "checkbox"),
      ],
    },
  ];
}

function derivarSecoesRiscos(raw: ModeloJson): Secao[] {
  const porCaminho = new Map(raw.blocos.filter((b) => b.tipo === "campo").map((b) => [b.caminho_xml, b]));
  const campo = (secaoId: string, id: string, caminhoXml: string, rotulo: string): CampoModelo[] => {
    const b = porCaminho.get(caminhoXml);
    if (!b) return [];
    return [
      {
        id,
        caminhoXml,
        secaoId,
        subsecao: rotulo,
        rotulo,
        textoOriginal: b.texto,
        tipoCampo: b.texto.trim().startsWith("☐") ? "checkbox" : "texto",
      },
    ];
  };

  return [
    {
      id: "riscos-1",
      titulo: "1. Identificação do Risco, Probabilidade, Impacto e Dano",
      orientacao: "Descrever o risco principal da contratação, classificar probabilidade e impacto e identificar o dano decorrente.",
      baseLegal: filtrarCorpus(["L14133.art18-X", "L14133.art6-XXVII-a"]),
      obrigatoria: true,
      campos: [
        ...campo("riscos-1", "riscos-1-c1", "/w:document/w:body/w:tbl[1]/w:tr[2]/w:tc[1]/w:p[2]", "Descrição do risco"),
        ...campo("riscos-1", "riscos-1-c2", "/w:document/w:body/w:tbl[1]/w:tr[2]/w:tc[2]/w:p[1]", "Probabilidade: Baixa"),
        ...campo("riscos-1", "riscos-1-c3", "/w:document/w:body/w:tbl[1]/w:tr[2]/w:tc[2]/w:p[2]", "Probabilidade: Média"),
        ...campo("riscos-1", "riscos-1-c4", "/w:document/w:body/w:tbl[1]/w:tr[2]/w:tc[2]/w:p[3]", "Probabilidade: Alta"),
        ...campo("riscos-1", "riscos-1-c5", "/w:document/w:body/w:tbl[1]/w:tr[2]/w:tc[3]/w:p[1]", "Impacto: Baixo"),
        ...campo("riscos-1", "riscos-1-c6", "/w:document/w:body/w:tbl[1]/w:tr[3]/w:tc[3]/w:p[1]", "Impacto: Médio"),
        ...campo("riscos-1", "riscos-1-c7", "/w:document/w:body/w:tbl[1]/w:tr[4]/w:tc[3]/w:p[1]", "Impacto: Alto"),
        ...campo("riscos-1", "riscos-1-c8", "/w:document/w:body/w:tbl[1]/w:tr[2]/w:tc[4]/w:p[2]", "Dano decorrente do risco"),
      ],
    },
    {
      id: "riscos-2",
      titulo: "2. Ação Preventiva e Responsável",
      orientacao: "Identificar a ação preventiva para reduzir a probabilidade de ocorrência do evento indesejado e o responsável.",
      baseLegal: filtrarCorpus(["L14133.art18-X", "L14133.art22"]),
      obrigatoria: true,
      campos: [
        ...campo("riscos-2", "riscos-2-c1", "/w:document/w:body/w:tbl[1]/w:tr[6]/w:tc[2]/w:p[2]", "Descrição da ação preventiva"),
        ...campo("riscos-2", "riscos-2-c2", "/w:document/w:body/w:tbl[1]/w:tr[6]/w:tc[3]/w:p[2]", "Responsável pela ação preventiva"),
      ],
    },
    {
      id: "riscos-3",
      titulo: "3. Ação Contingencial e Responsável",
      orientacao: "Identificar a ação contingencial para mitigar os efeitos caso o dano ocorra e o responsável; riscos extras vão em acréscimos.",
      baseLegal: filtrarCorpus(["L14133.art18-X", "L14133.art22", "L14133.art22-p1"]),
      obrigatoria: true,
      campos: [
        ...campo("riscos-3", "riscos-3-c1", "/w:document/w:body/w:tbl[1]/w:tr[7]/w:tc[2]/w:p[2]", "Descrição da ação contingencial"),
        ...campo("riscos-3", "riscos-3-c2", "/w:document/w:body/w:tbl[1]/w:tr[7]/w:tc[3]/w:p[2]", "Responsável pela ação contingencial"),
      ],
    },
  ];
}

function construirTrArtefato(
  modeloPge: ModeloPgeTr,
  blocos: BlocoModelo[],
  nome: string,
  descricao: string,
  baseExtra: string[] = [],
): Artefato {
  return {
    tipo: "tr",
    nome,
    sigla: "TR",
    fase: "planejamento",
    descricao,
    baseLegal: filtrarCorpus(["L14133.art6-XXIII", "L14133.art40-p1", ...baseExtra]),
    modeloPge,
    secoes: derivarSecoesPorTitulosNivel2(modeloPge, blocos),
  };
}

const dfdJson = asModeloJson(dfdRaw);
const etpJson = asModeloJson(etpRaw);
const riscosJson = asModeloJson(analiseRiscosRaw);
const trGeralJson = asModeloJson(trGeralRaw);
const trMaoDeObraJson = asModeloJson(trMaoDeObraRaw);
const trLocacaoJson = asModeloJson(trLocacaoRaw);
const trEngenhariaJson = asModeloJson(trEngenhariaRaw);

export const ARTEFATOS_TR_POR_MODELO: Record<ModeloPgeTr, Artefato> = {
  "termo-de-referencia-bens": construirTrArtefato(
    "termo-de-referencia-bens",
    isolarBlocosTrGeral(trGeralJson, "bens"),
    "Termo de Referência — Bens Comuns",
    "Modelo oficial da PGE para aquisição de bens comuns (art. 6º, XXIII, e art. 40, § 1º).",
  ),
  "termo-de-referencia-servicos": construirTrArtefato(
    "termo-de-referencia-servicos",
    isolarBlocosTrGeral(trGeralJson, "servicos"),
    "Termo de Referência — Serviços Comuns",
    "Modelo oficial da PGE para serviços sem dedicação exclusiva de mão de obra e sem prorrogação.",
  ),
  "termo-de-referencia-locacao-de-imoveis": construirTrArtefato(
    "termo-de-referencia-locacao-de-imoveis",
    trLocacaoJson.blocos,
    "Termo de Referência — Locação de Imóveis",
    "Modelo oficial da PGE para locação de imóvel por inexigibilidade (art. 6º, XXIII, e art. 74, V).",
    ["L14133.art74-V"],
  ),
  "termo-de-referencia-servicos-de-engenharia": construirTrArtefato(
    "termo-de-referencia-servicos-de-engenharia",
    trEngenhariaJson.blocos,
    "Termo de Referência — Obras e Serviços de Engenharia",
    "Modelo oficial da PGE para obras e serviços de engenharia (art. 6º, XXIII).",
  ),
  "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra": construirTrArtefato(
    "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra",
    trMaoDeObraJson.blocos,
    "Termo de Referência — Dedicação Exclusiva de Mão de Obra",
    "Modelo oficial da PGE para serviços com dedicação exclusiva de mão de obra (art. 6º, XXIII, e art. 47).",
    ["L14133.art47-II", "L14133.art47-p1"],
  ),
};

export const ARTEFATOS_TR_POR_TIPO_CONTRATACAO: Record<TipoContratacao, Artefato> = {
  bens_comuns: ARTEFATOS_TR_POR_MODELO["termo-de-referencia-bens"],
  servicos_comuns: ARTEFATOS_TR_POR_MODELO["termo-de-referencia-servicos"],
  locacao_imovel: ARTEFATOS_TR_POR_MODELO["termo-de-referencia-locacao-de-imoveis"],
  engenharia: ARTEFATOS_TR_POR_MODELO["termo-de-referencia-servicos-de-engenharia"],
  dedicacao_exclusiva: ARTEFATOS_TR_POR_MODELO["termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra"],
};

export const ARTEFATOS: Record<TipoArtefato, Artefato> = {
  dfd: {
    tipo: "dfd",
    nome: "Documento de Formalização da Demanda",
    sigla: "DFD",
    fase: "planejamento",
    descricao: "Registro da necessidade pela área requisitante conforme o modelo oficial da PGE.",
    baseLegal: filtrarCorpus(["L14133.art18", "L14133.art18-I", "L14133.art40"]),
    modeloPge: "documento-de-formalizacao-da-demanda",
    secoes: derivarSecoesDfd(dfdJson),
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
    descricao: "Os 13 elementos do art. 18, § 1º, estruturados conforme o modelo oficial da PGE.",
    baseLegal: filtrarCorpus(["L14133.art6-XX", "L14133.art18-p1", "L14133.art18-p2"]),
    modeloPge: "estudo-tecnico-preliminar",
    secoes: derivarSecoesPorTitulosNivel2("estudo-tecnico-preliminar", etpJson.blocos),
  },
  riscos: {
    tipo: "riscos",
    nome: "Mapa de Riscos",
    sigla: "Riscos",
    fase: "planejamento",
    descricao: "Análise dos riscos da contratação conforme o modelo oficial da PGE (art. 18, X, e art. 22).",
    baseLegal: filtrarCorpus(["L14133.art18-X", "L14133.art22", "L14133.art22-p1", "L14133.art6-XXVII"]),
    modeloPge: "analise-de-riscos",
    secoes: derivarSecoesRiscos(riscosJson),
  },
  tr: ARTEFATOS_TR_POR_MODELO["termo-de-referencia-bens"],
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

export function obterArtefato(tipo: TipoArtefato, tipoContratacao?: TipoContratacao): Artefato {
  if (tipo === "tr" && tipoContratacao) {
    return ARTEFATOS_TR_POR_MODELO[modeloPgeParaTipoContratacao(tipoContratacao)];
  }
  return ARTEFATOS[tipo];
}

export const LISTA_ARTEFATOS = Object.values(ARTEFATOS);

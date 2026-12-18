import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { DOMParser, XMLSerializer, type Document, type Element, type Node } from "@xmldom/xmldom";
import { z } from "zod";
import type { TipoArtefato } from "@/lib/artefatos";

const W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const XML_NS = "http://www.w3.org/XML/1998/namespace";

const MODELOS_DIR = path.join(process.cwd(), "data", "modelos-pge");
const ORIGINAIS_DIR = path.join(MODELOS_DIR, "originais");

export const MODELOS_PGE = [
  "analise-de-riscos",
  "documento-de-formalizacao-da-demanda",
  "estudo-tecnico-preliminar",
  "termo-de-referencia-bens",
  "termo-de-referencia-servicos",
  "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra",
  "termo-de-referencia-locacao-de-imoveis",
  "termo-de-referencia-servicos-de-engenharia",
] as const;

export type ModeloPge = (typeof MODELOS_PGE)[number];

export type TipoBloco = "titulo" | "texto_fixo" | "campo" | "tabela";

export interface BlocoModelo {
  tipo: TipoBloco;
  nivel: number;
  texto: string;
  caminho_xml: string;
}

export interface ModeloJson {
  modelo: string;
  arquivoOriginal: string;
  blocos: BlocoModelo[];
}

interface ConfigModelo {
  arquivoJson: string;
  arquivoDocx: string;
  parteTr?: "bens" | "servicos";
}

const CONFIG_MODELOS: Record<ModeloPge, ConfigModelo> = {
  "analise-de-riscos": {
    arquivoJson: "analise-de-riscos.json",
    arquivoDocx: "analise-de-riscos.docx",
  },
  "documento-de-formalizacao-da-demanda": {
    arquivoJson: "documento-de-formalizacao-da-demanda.json",
    arquivoDocx: "documento-de-formalizacao-da-demanda.docx",
  },
  "estudo-tecnico-preliminar": {
    arquivoJson: "estudo-tecnico-preliminar.json",
    arquivoDocx: "estudo-tecnico-preliminar.docx",
  },
  "termo-de-referencia-bens": {
    arquivoJson: "termo-de-referencia.json",
    arquivoDocx: "termo-de-referencia.docx",
    parteTr: "bens",
  },
  "termo-de-referencia-servicos": {
    arquivoJson: "termo-de-referencia.json",
    arquivoDocx: "termo-de-referencia.docx",
    parteTr: "servicos",
  },
  "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra": {
    arquivoJson: "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra.json",
    arquivoDocx: "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra.docx",
  },
  "termo-de-referencia-locacao-de-imoveis": {
    arquivoJson: "termo-de-referencia-locacao-de-imoveis.json",
    arquivoDocx: "termo-de-referencia-locacao-de-imoveis.docx",
  },
  "termo-de-referencia-servicos-de-engenharia": {
    arquivoJson: "termo-de-referencia-servicos-de-engenharia.json",
    arquivoDocx: "termo-de-referencia-servicos-de-engenharia.docx",
  },
};

export const ItemTabelaSchema = z.object({
  lote: z.union([z.string(), z.number()]).optional(),
  item: z.union([z.string(), z.number()]).optional(),
  descricao: z.string(),
  codigoSimas: z.string().optional(),
  unidade: z.string().optional(),
  quantidade: z.union([z.number(), z.string()]),
  valorUnitario: z.union([z.number(), z.string()]),
});

export type ItemTabela = z.infer<typeof ItemTabelaSchema>;

export const AcrescimoSchema = z.object({
  alvo: z.string().optional(),
  secao: z.string().optional(),
  titulo: z.string().optional(),
  texto: z.string().min(1),
  fontes: z.array(z.string()).optional(),
});

export type AcrescimoDocx = z.infer<typeof AcrescimoSchema>;

export const MetadadosSchema = z
  .object({
    numeroDocumento: z.string().optional(),
    pae: z.string().optional(),
    memorando: z.string().optional(),
    orgao: z.string().optional(),
    unidadeCompras: z.string().optional(),
    cidadeData: z.string().optional(),
    servidor: z.string().optional(),
    cargoMatricula: z.string().optional(),
    assinatura: z.string().optional(),
  })
  .optional();

export const ResultadoSecaoExportSchema = z.object({
  id: z.string(),
  paragrafos: z.array(
    z.object({
      texto: z.string(),
      fontes: z.array(z.string()).optional(),
    }),
  ),
});

export const ExportarDocxSchema = z.object({
  modelo: z.string().min(1),
  submodelo: z.enum(["bens", "servicos"]).optional(),
  metadados: MetadadosSchema,
  campos: z.record(z.string(), z.union([z.string(), z.boolean()])).optional(),
  itens: z.array(ItemTabelaSchema).optional(),
  tabelaPrecos: z.array(ItemTabelaSchema).optional(),
  locacao: z
    .object({
      valorMensal: z.union([z.number(), z.string()]).optional(),
      valorAnual: z.union([z.number(), z.string()]).optional(),
    })
    .optional(),
  acrescimos: z.array(AcrescimoSchema).optional(),
  dados: z.record(z.string(), z.string()).optional(),
  resultado: z
    .object({
      tipo: z.string().optional(),
      secoes: z.array(ResultadoSecaoExportSchema),
      pendencias: z.array(z.string()).optional(),
      hash: z.string().optional(),
      registro: z.object({ modelo: z.string(), geradoEm: z.string() }).optional(),
    })
    .optional(),
});

export type ExportarDocxInput = z.infer<typeof ExportarDocxSchema>;

const ETP_SECAO_PARA_PGE: Record<string, string> = {
  "13": "13.1",
  "etp-I": "1",
  "etp-II": "9",
  "etp-III": "3",
  "etp-IV": "5",
  "etp-V": "2",
  "etp-VI": "6",
  "etp-VII": "4",
  "etp-VIII": "7",
  "etp-IX": "10",
  "etp-X": "11",
  "etp-XI": "8",
  "etp-XII": "12",
  "etp-XIII": "13.1",
};

const TR_SECAO_PARA_PGE: Record<string, string> = {
  "tr-a": "1",
  "tr-b": "3",
  "tr-c": "3",
  "tr-d": "7",
  "tr-e": "8",
  "tr-f": "9",
  "tr-g": "9",
  "tr-h": "6",
  "tr-i": "1",
  "tr-j": "10",
};

/**
 * Resolve nomes amigáveis ou aliases de artefato para um dos 8 modelos lógicos da PGE.
 */
export function resolverModeloPge(modelo: string, submodelo?: "bens" | "servicos"): ModeloPge | null {
  const m = modelo.trim().toLowerCase();
  if ((MODELOS_PGE as readonly string[]).includes(m)) {
    return m as ModeloPge;
  }
  if (m === "termo-de-referencia" || m === "tr") {
    return submodelo === "servicos" ? "termo-de-referencia-servicos" : "termo-de-referencia-bens";
  }
  if (m === "dfd") return "documento-de-formalizacao-da-demanda";
  if (m === "etp") return "estudo-tecnico-preliminar";
  if (m === "riscos" || m === "ar") return "analise-de-riscos";
  return null;
}

/**
 * Carrega o JSON estruturado correspondente ao modelo lógico (isolando Parte 1 ou Parte 2 no TR geral).
 */
export function obterModeloJson(modelo: ModeloPge): ModeloJson {
  const cfg = CONFIG_MODELOS[modelo];
  const raw: ModeloJson = JSON.parse(fs.readFileSync(path.join(MODELOS_DIR, cfg.arquivoJson), "utf8"));
  if (!cfg.parteTr) return raw;

  const idxServicos = raw.blocos.findIndex(
    (b) => b.tipo === "titulo" && b.texto.startsWith("TERMO DE REFERÊNCIA DE SERVIÇOS"),
  );
  if (idxServicos === -1) return raw;

  return {
    modelo,
    arquivoOriginal: raw.arquivoOriginal,
    blocos: cfg.parteTr === "bens" ? raw.blocos.slice(0, idxServicos) : raw.blocos.slice(idxServicos),
  };
}

export function suportaModeloPge(tipo: TipoArtefato): boolean {
  return tipo === "dfd" || tipo === "etp" || tipo === "riscos" || tipo === "tr";
}

function childElements(parent: Node, localName?: string): Element[] {
  const out: Element[] = [];
  for (let n = parent.firstChild; n; n = n.nextSibling) {
    if (n.nodeType === 1) {
      const el = n as Element;
      const name = el.localName ?? el.nodeName.replace(/^[^:]+:/, "");
      if (!localName || name === localName) out.push(el);
    }
  }
  return out;
}

function findFirstChild(parent: Node, localName: string): Element | null {
  return childElements(parent, localName)[0] ?? null;
}

function extrairTextoElemento(el: Element): string {
  const partes: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === 1) {
      const e = node as Element;
      const ln = e.localName ?? e.nodeName.replace(/^[^:]+:/, "");
      if (ln === "t") {
        partes.push(e.textContent ?? "");
        return;
      }
      if (ln === "tab") {
        partes.push("\t");
        return;
      }
      if (ln === "br") {
        partes.push("\n");
        return;
      }
    }
    for (let c = node.firstChild; c; c = c.nextSibling) walk(c);
  };
  walk(el);
  return partes
    .join("")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]*\n[ \t]*/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/**
 * Mapeia todo caminho_xml do formato `/w:document/w:body/...` para o Element correspondente no DOM.
 */
function indexarCaminhosXml(body: Element): Map<string, Element> {
  const map = new Map<string, Element>();
  let pIdx = 0;
  let tblIdx = 0;

  for (const child of childElements(body)) {
    const ln = child.localName ?? child.nodeName.replace(/^[^:]+:/, "");
    if (ln === "p") {
      pIdx++;
      map.set(`/w:document/w:body/w:p[${pIdx}]`, child);
    } else if (ln === "tbl") {
      tblIdx++;
      const tblPath = `/w:document/w:body/w:tbl[${tblIdx}]`;
      map.set(tblPath, child);
      const trs = childElements(child, "tr");
      trs.forEach((tr, rZero) => {
        const trPath = `${tblPath}/w:tr[${rZero + 1}]`;
        map.set(trPath, tr);
        const tcs = childElements(tr, "tc");
        tcs.forEach((tc, cZero) => {
          const tcPath = `${trPath}/w:tc[${cZero + 1}]`;
          map.set(tcPath, tc);
          const ps = childElements(tc, "p");
          ps.forEach((p, pZero) => {
            map.set(`${tcPath}/w:p[${pZero + 1}]`, p);
          });
        });
      });
    }
  }
  return map;
}

/**
 * Interpreta valores numéricos em formato pt-BR ("R$ 1.234,56" ou "10,5") ou decimal padrão ("1234.56").
 */
export function parseNumeroMonetario(valor: number | string | undefined | null): number {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : 0;
  if (!valor) return 0;
  const limpo = String(valor)
    .replace(/R\$/gi, "")
    .replace(/\s+/g, "")
    .trim();
  if (!limpo) return 0;
  // Se contém vírgula, assume pt-BR (ponto = milhar, vírgula = decimal).
  if (limpo.includes(",")) {
    const normalizado = limpo.replace(/\./g, "").replace(",", ".");
    const n = Number(normalizado);
    return Number.isFinite(n) ? n : 0;
  }
  // Sem vírgula: verifica padrão de milhar brasileiro tipo "1.200" (3 dígitos após último ponto) vs decimal "10.5".
  if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    const n = Number(limpo.replace(/\./g, ""));
    return Number.isFinite(n) ? n : 0;
  }
  const n = Number(limpo);
  return Number.isFinite(n) ? n : 0;
}

export function formatarMoedaBrl(valor: number): string {
  const arredondado = Math.round((valor + Number.EPSILON) * 100) / 100;
  const formatado = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(arredondado);
  return `R$ ${formatado}`;
}

function formatarQuantidade(valor: number | string): string {
  if (typeof valor === "string") return valor.trim();
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 }).format(valor);
}

function cloneFirstRPr(p: Element): Element | null {
  const runs = childElements(p, "r");
  for (const r of runs) {
    const rPr = findFirstChild(r, "rPr");
    if (rPr) return rPr.cloneNode(true) as Element;
  }
  const pPr = findFirstChild(p, "pPr");
  const pRPr = pPr ? findFirstChild(pPr, "rPr") : null;
  return pRPr ? (pRPr.cloneNode(true) as Element) : null;
}

function removerItalicoDeRPr(rPr: Element) {
  for (const child of childElements(rPr)) {
    const ln = child.localName ?? child.nodeName.replace(/^[^:]+:/, "");
    if (ln === "i" || ln === "iCs") {
      rPr.removeChild(child);
    }
  }
}

function criarRunTexto(doc: Document, texto: string, rPrModelo: Element | null, opts?: { negrito?: boolean }): Element {
  const r = doc.createElementNS(W_NS, "w:r");
  const rPr = rPrModelo ? (rPrModelo.cloneNode(true) as Element) : doc.createElementNS(W_NS, "w:rPr");
  if (opts?.negrito) {
    if (!findFirstChild(rPr, "b")) {
      const b = doc.createElementNS(W_NS, "w:b");
      b.setAttributeNS(W_NS, "w:val", "1");
      rPr.appendChild(b);
    }
    if (!findFirstChild(rPr, "bCs")) {
      const bCs = doc.createElementNS(W_NS, "w:bCs");
      bCs.setAttributeNS(W_NS, "w:val", "1");
      rPr.appendChild(bCs);
    }
  }
  if (rPr.childNodes.length > 0) r.appendChild(rPr);

  const linhas = texto.split(/\r?\n/);
  linhas.forEach((linha, idx) => {
    if (idx > 0) {
      r.appendChild(doc.createElementNS(W_NS, "w:br"));
    }
    const t = doc.createElementNS(W_NS, "w:t");
    t.setAttributeNS(XML_NS, "xml:space", "preserve");
    t.appendChild(doc.createTextNode(linha));
    r.appendChild(t);
  });
  return r;
}

function substituirTextoParagrafo(doc: Document, p: Element, novoTexto: string, opcoes?: { removerItalicoPlaceholder?: boolean }) {
  const rPrBase = cloneFirstRPr(p);
  if (rPrBase && opcoes?.removerItalicoPlaceholder) {
    removerItalicoDeRPr(rPrBase);
  }
  for (const r of childElements(p, "r")) {
    // Preserva marcações que não são texto de campo (como commentReference antes da remoção global, embora já removamos comentários).
    if (!findFirstChild(r, "commentReference")) {
      p.removeChild(r);
    }
  }
  p.appendChild(criarRunTexto(doc, novoTexto, rPrBase));
}

function ehPlaceholderItalico(textoOriginal: string): boolean {
  const t = textoOriginal.trim();
  return (
    t === "" ||
    t.startsWith("(preencher") ||
    t.startsWith("(Descrever") ||
    t.startsWith("(Especificar") ||
    t.startsWith("(Caso se assinale") ||
    t === "xxx."
  );
}

function aplicarFormatoCampo(textoOriginal: string, valor: string | boolean): { texto: string; removerItalico: boolean } {
  const orig = textoOriginal.trim();

  // Checkboxes (☐ ...)
  if (orig.startsWith("☐") || orig.startsWith("☒")) {
    if (typeof valor === "boolean") {
      const box = valor ? "☒" : "☐";
      return { texto: orig.replace(/^[☐☒]/, box), removerItalico: false };
    }
    const v = valor.trim();
    const vLower = v.toLowerCase();
    if (vLower === "true" || vLower === "sim" || v === "☒" || vLower === "[x]") {
      return { texto: orig.replace(/^[☐☒]/, "☒"), removerItalico: false };
    }
    if (vLower === "false" || v === "☐" || v === "[ ]") {
      return { texto: orig.replace(/^[☐☒]/, "☐"), removerItalico: false };
    }
    if (v.startsWith("☐") || v.startsWith("☒")) {
      return { texto: v, removerItalico: false };
    }
    // Checkbox com complemento editável (ex.: "☐ Outro: nnn", "☐ Especificar:", "☐ Sim. (Especificar)")
    if (orig.includes(":")) {
      const prefixo = orig.slice(0, orig.indexOf(":") + 1).replace(/^☐/, "☒");
      return { texto: `${prefixo} ${v}`, removerItalico: false };
    }
    if (/\(Especificar\)/i.test(orig)) {
      return { texto: orig.replace(/^☐/, "☒").replace(/\(Especificar\)/i, v), removerItalico: false };
    }
    return { texto: `${orig.replace(/^☐/, "☒")} ${v}`, removerItalico: false };
  }

  if (typeof valor === "boolean") {
    return { texto: valor ? "Sim" : "Não", removerItalico: true };
  }

  const v = valor.trim();
  if (!v) return { texto: textoOriginal, removerItalico: false };

  if (/^PAE\s+n[º°]/i.test(orig)) {
    return { texto: /^PAE/i.test(v) ? v : `PAE nº ${v}`, removerItalico: false };
  }
  if (/^Memorando\s+n[º°]/i.test(orig)) {
    return { texto: /^Memorando/i.test(v) ? v : `Memorando n° ${v}`, removerItalico: false };
  }
  if (/^À\s+\.\.\./.test(orig)) {
    return { texto: /^À\s+/i.test(v) ? v : `À ${v.replace(/,+$/, "")},`, removerItalico: false };
  }
  if (orig.startsWith("Solicito que seja providenciada a solução para")) {
    return {
      texto: v.startsWith("Solicito") ? v : `Solicito que seja providenciada a solução para ${v.replace(/\.+$/, "")}.`,
      removerItalico: true,
    };
  }
  if (orig.startsWith("Estimo que o quantitativo necessário é de")) {
    return {
      texto: v.startsWith("Estimo") ? v : `Estimo que o quantitativo necessário é de ${v.replace(/\.+$/, "")}.`,
      removerItalico: true,
    };
  }
  if (orig.startsWith("Informo que a aquisição deve ser feita até")) {
    return {
      texto: v.startsWith("Informo") ? v : `Informo que a aquisição deve ser feita até ${v.replace(/\.+$/, "")}.`,
      removerItalico: true,
    };
  }
  const rotuloMatch = orig.match(/^(Justificativa|Especificar|Detalhamento|Descrever solução|Indicar os itens|Especificar item do PCA)\s*:/i);
  if (rotuloMatch) {
    const rotulo = rotuloMatch[1];
    const rePrefixo = new RegExp(`^${rotulo}\\s*:`, "i");
    return {
      texto: rePrefixo.test(v) ? v : `${rotulo}: ${v}`,
      removerItalico: true,
    };
  }

  return { texto: v, removerItalico: ehPlaceholderItalico(orig) };
}

function preencherParagrafoCampo(
  doc: Document,
  p: Element,
  bloco: BlocoModelo,
  valor: string | boolean,
  modelo: ModeloPge,
) {
  // Caso especial: Análise de Risco p[1] contém título "ANÁLISE DE RISCO" + <w:br/> + "PAE nº aaaa/nnnn"
  if (modelo === "analise-de-riscos" && bloco.caminho_xml === "/w:document/w:body/w:p[1]" && bloco.tipo === "campo") {
    const runs = childElements(p, "r");
    let aposBr = false;
    let rPrPae: Element | null = null;
    const paraRemover: Element[] = [];
    for (const r of runs) {
      if (aposBr) {
        if (!rPrPae) {
          const rPr = findFirstChild(r, "rPr");
          if (rPr) rPrPae = rPr.cloneNode(true) as Element;
        }
        paraRemover.push(r);
      } else if (findFirstChild(r, "br")) {
        aposBr = true;
      }
    }
    if (aposBr) {
      for (const r of paraRemover) p.removeChild(r);
      const { texto } = aplicarFormatoCampo(bloco.texto, valor);
      p.appendChild(criarRunTexto(doc, texto, rPrPae));
      return;
    }
  }

  // Caso especial: checkbox (☐) preserva todos os runs posteriores quando é só marcar/desmarcar
  const textoAtual = extrairTextoElemento(p);
  if (
    (textoAtual.startsWith("☐") || textoAtual.startsWith("☒")) &&
    (typeof valor === "boolean" ||
      /^(true|false|sim|☒|☐|\[x\]|\[ \])$/i.test(String(valor).trim()))
  ) {
    const marcar =
      typeof valor === "boolean"
        ? valor
        : /^(true|sim|☒|\[x\])$/i.test(String(valor).trim());
    const box = marcar ? "☒" : "☐";
    const runs = childElements(p, "r");
    for (const r of runs) {
      const ts = childElements(r, "t");
      for (const t of ts) {
        const txt = t.textContent ?? "";
        if (/^[☐☒]/.test(txt)) {
          t.textContent = txt.replace(/^[☐☒]/, box);
          return;
        }
      }
    }
  }

  const { texto, removerItalico } = aplicarFormatoCampo(bloco.texto, valor);
  substituirTextoParagrafo(doc, p, texto, { removerItalicoPlaceholder: removerItalico });
}

function resolverElementoAlvo(nodes: Map<string, Element>, caminhoXml: string): Element | null {
  const el = nodes.get(caminhoXml);
  if (!el) return null;
  const ln = el.localName ?? el.nodeName.replace(/^[^:]+:/, "");
  if (ln === "p") return el;
  if (ln === "tc") {
    const ps = childElements(el, "p");
    return ps[ps.length - 1] ?? null;
  }
  return null;
}

function ehCelulaSecao13Etp(modelo: ModeloPge, caminhoXml: string): boolean {
  return modelo === "estudo-tecnico-preliminar" && caminhoXml.startsWith("/w:document/w:body/w:tbl[1]/w:tr[113]");
}

/**
 * Resolve uma referência de seção amigável (ex.: "1", "1.1", "etp-I", "tr-a") para o bloco campo/âncora correspondente.
 */
function encontrarAlvoPorSecao(json: ModeloJson, secao: string): string | null {
  const chave = secao.trim();
  const secaoMapeada = ETP_SECAO_PARA_PGE[chave] ?? TR_SECAO_PARA_PGE[chave] ?? chave;
  const norm = secaoMapeada.toLowerCase();

  const blocos = json.blocos;
  // Passagem 1: casamento exato ou por prefixo numérico (ex.: "1 –", "1.1 -", "13.1 -").
  let idxTitulo = blocos.findIndex((b) => {
    if (b.tipo !== "titulo") return false;
    const t = b.texto.trim().toLowerCase();
    return (
      t === norm ||
      t.startsWith(`${norm} `) ||
      t.startsWith(`${norm}-`) ||
      t.startsWith(`${norm}–`) ||
      t.startsWith(`${norm}.`)
    );
  });
  // Passagem 2: substring somente quando não há casamento por prefixo (ex.: nome da seção).
  if (idxTitulo === -1 && norm.length >= 3) {
    idxTitulo = blocos.findIndex((b) => b.tipo === "titulo" && b.texto.toLowerCase().includes(norm));
  }

  if (idxTitulo !== -1) {
    const tituloNivel = blocos[idxTitulo].nivel;
    let ultimoCampoSecao: BlocoModelo | null = null;
    for (let i = idxTitulo + 1; i < blocos.length; i++) {
      const b = blocos[i];
      if (b.tipo === "titulo" && b.nivel <= tituloNivel) break;
      if (b.tipo === "campo") {
        // No ETP, prefere o primeiro campo aberto (não checkbox) se existir; senão o último campo da seção.
        if (b.texto === "" || b.texto === "(preencher aqui)") {
          return b.caminho_xml;
        }
        ultimoCampoSecao = b;
      }
    }
    if (ultimoCampoSecao) return ultimoCampoSecao.caminho_xml;

    // Se a seção não tem bloco `campo` (ex.: título puro sem subcampo), usa o último texto_fixo da seção como âncora.
    for (let i = idxTitulo + 1; i < blocos.length; i++) {
      const b = blocos[i];
      if (b.tipo === "titulo" && b.nivel <= tituloNivel) break;
      if (b.tipo === "texto_fixo") ultimoCampoSecao = b;
    }
    if (ultimoCampoSecao) return ultimoCampoSecao.caminho_xml;
  }

  return null;
}

function encontrarAncoraPadraoFimCorpo(json: ModeloJson): string | null {
  // Insere antes do bloco de data ("Cidade (...)") para manter data e assinatura ao final.
  const idxCidade = json.blocos.findIndex((b) => b.tipo === "campo" && /^Cidade\s*\(/i.test(b.texto));
  if (idxCidade > 0) {
    for (let i = idxCidade - 1; i >= 0; i--) {
      const b = json.blocos[i];
      if (b.caminho_xml.startsWith("/w:document/w:body/w:p[")) return b.caminho_xml;
    }
  }
  return json.blocos[json.blocos.length - 1]?.caminho_xml ?? null;
}

function criarParagrafoAcrescimo(
  doc: Document,
  ancora: Element,
  texto: string,
  titulo?: string,
  fontes?: string[],
): Element {
  const p = doc.createElementNS(W_NS, "w:p");
  const pPrAncora = findFirstChild(ancora, "pPr");
  if (pPrAncora) {
    const pPr = pPrAncora.cloneNode(true) as Element;
    for (const c of childElements(pPr)) {
      const ln = c.localName ?? c.nodeName.replace(/^[^:]+:/, "");
      if (ln === "pageBreakBefore" || ln === "sectPr") pPr.removeChild(c);
    }
    p.appendChild(pPr);
  }

  const rPrBase = cloneFirstRPr(ancora);
  if (rPrBase) removerItalicoDeRPr(rPrBase);

  const prefixo = titulo ? `Acréscimo (${titulo}): ` : "Acréscimo: ";
  p.appendChild(criarRunTexto(doc, prefixo, rPrBase, { negrito: true }));
  const sufixoFontes = fontes && fontes.length > 0 ? ` (Fonte: ${fontes.join("; ")})` : "";
  p.appendChild(criarRunTexto(doc, `${texto}${sufixoFontes}`, rPrBase));
  return p;
}

function preencherCelulaSimples(doc: Document, tc: Element, texto: string, opcoes?: { negrito?: boolean }) {
  let p = findFirstChild(tc, "p");
  if (!p) {
    p = doc.createElementNS(W_NS, "w:p");
    tc.appendChild(p);
  }
  const rPrBase = cloneFirstRPr(p);
  if (rPrBase) removerItalicoDeRPr(rPrBase);
  for (const r of childElements(p, "r")) {
    p.removeChild(r);
  }
  p.appendChild(criarRunTexto(doc, texto, rPrBase, opcoes));
}

function aplicarTabelaPrecosEtp(doc: Document, body: Element, itens?: ItemTabela[]) {
  const tbl = findFirstChild(body, "tbl");
  if (!tbl) return;
  const trs = childElements(tbl, "tr");
  const idxCabecalho = trs.findIndex((tr) => {
    const tcs = childElements(tr, "tc");
    return tcs.some((tc) => extrairTextoElemento(tc).includes("6.2 - Estimativa de preço"));
  });
  if (idxCabecalho === -1) return;

  const idxTotal = trs.findIndex((tr, i) => {
    if (i <= idxCabecalho) return false;
    const tcs = childElements(tr, "tc");
    return tcs.some((tc) => extrairTextoElemento(tc).toUpperCase() === "TOTAL");
  });
  if (idxTotal === -1) return;

  let linhasItem = trs.slice(idxCabecalho + 1, idxTotal);
  const trTotal = trs[idxTotal];

  if (itens && itens.length > 0) {
    const qtdOriginal = linhasItem.length;
    while (linhasItem.length < itens.length) {
      const modeloRow = linhasItem[linhasItem.length - 1];
      const novaRow = modeloRow.cloneNode(true) as Element;
      tbl.insertBefore(novaRow, trTotal);
      linhasItem.push(novaRow);
    }

    itens.forEach((item, idx) => {
      const tcs = childElements(linhasItem[idx], "tc");
      if (tcs.length < 6) return;
      if (item.item !== undefined || idx >= qtdOriginal) {
        preencherCelulaSimples(doc, tcs[1], String(item.item ?? idx + 1));
      }
      preencherCelulaSimples(doc, tcs[2], item.descricao);
      const unit = parseNumeroMonetario(item.valorUnitario);
      preencherCelulaSimples(doc, tcs[3], formatarMoedaBrl(unit));
      preencherCelulaSimples(doc, tcs[4], formatarQuantidade(item.quantidade));
    });
  }

  // Recalcula e corrige SEMPRE os subtotais por linha e o TOTAL no servidor.
  let totalGeral = 0;
  for (const tr of linhasItem) {
    const tcs = childElements(tr, "tc");
    if (tcs.length < 6) continue;
    const unit = parseNumeroMonetario(extrairTextoElemento(tcs[3]));
    const qtd = parseNumeroMonetario(extrairTextoElemento(tcs[4]));
    const subtotal = Math.round((unit * qtd + Number.EPSILON) * 100) / 100;
    totalGeral += subtotal;
    preencherCelulaSimples(doc, tcs[5], formatarMoedaBrl(subtotal));
  }

  const totalTcs = childElements(trTotal, "tc");
  if (totalTcs.length >= 3) {
    preencherCelulaSimples(doc, totalTcs[2], formatarMoedaBrl(totalGeral), { negrito: true });
  }
}

function aplicarTabelaItensTr(doc: Document, tbl: Element, itens?: ItemTabela[]) {
  const trs = childElements(tbl, "tr");
  const idxCabecalho = trs.findIndex((tr) => {
    const textos = childElements(tr, "tc").map(extrairTextoElemento);
    return textos.includes("Lote") && textos.includes("Item") && textos.some((t) => t.includes("Valor Unitário"));
  });
  if (idxCabecalho === -1) return;

  const idxTotal = trs.findIndex((tr, i) => {
    if (i <= idxCabecalho) return false;
    return childElements(tr, "tc").some((tc) => extrairTextoElemento(tc).includes("VALOR GLOBAL ESTIMADO"));
  });
  if (idxTotal === -1) return;

  const linhasItem = trs.slice(idxCabecalho + 1, idxTotal);
  const trTotal = trs[idxTotal];

  if (itens && itens.length > 0) {
    const qtdOriginal = linhasItem.length;
    while (linhasItem.length < itens.length) {
      const novaRow = linhasItem[linhasItem.length - 1].cloneNode(true) as Element;
      tbl.insertBefore(novaRow, trTotal);
      linhasItem.push(novaRow);
    }

    itens.forEach((item, idx) => {
      const tcs = childElements(linhasItem[idx], "tc");
      if (tcs.length < 8) return;
      if (item.lote !== undefined) preencherCelulaSimples(doc, tcs[0], String(item.lote));
      if (item.item !== undefined || idx >= qtdOriginal) {
        preencherCelulaSimples(doc, tcs[1], String(item.item ?? idx + 1));
      }
      preencherCelulaSimples(doc, tcs[2], item.descricao);
      if (item.codigoSimas !== undefined) preencherCelulaSimples(doc, tcs[3], item.codigoSimas);
      if (item.unidade !== undefined) preencherCelulaSimples(doc, tcs[4], item.unidade);
      preencherCelulaSimples(doc, tcs[5], formatarQuantidade(item.quantidade));
      const unit = parseNumeroMonetario(item.valorUnitario);
      preencherCelulaSimples(doc, tcs[6], formatarMoedaBrl(unit));
    });
  }

  let totalGeral = 0;
  for (const tr of linhasItem) {
    const tcs = childElements(tr, "tc");
    if (tcs.length < 8) continue;
    const qtd = parseNumeroMonetario(extrairTextoElemento(tcs[5]));
    const unit = parseNumeroMonetario(extrairTextoElemento(tcs[6]));
    const subtotal = Math.round((qtd * unit + Number.EPSILON) * 100) / 100;
    totalGeral += subtotal;
    preencherCelulaSimples(doc, tcs[7], formatarMoedaBrl(subtotal));
  }

  const totalTcs = childElements(trTotal, "tc");
  if (totalTcs.length >= 3) {
    preencherCelulaSimples(doc, totalTcs[2], formatarMoedaBrl(totalGeral), { negrito: true });
  }
}

function aplicarValoresLocacao(
  doc: Document,
  body: Element,
  locacao?: { valorMensal?: number | string; valorAnual?: number | string },
) {
  const tbl = findFirstChild(body, "tbl");
  if (!tbl) return;
  const trs = childElements(tbl, "tr");
  let tcMensal: Element | null = null;
  let tcAnual: Element | null = null;
  for (const tr of trs) {
    const tcs = childElements(tr, "tc");
    if (tcs.length >= 3) {
      const rot = extrairTextoElemento(tcs[1]).toUpperCase();
      if (rot === "VALOR MENSAL ESTIMADO") tcMensal = tcs[2];
      if (rot === "VALOR ANUAL ESTIMADO") tcAnual = tcs[2];
    }
  }
  if (!tcMensal || !tcAnual) return;

  const mensal =
    locacao?.valorMensal !== undefined
      ? parseNumeroMonetario(locacao.valorMensal)
      : parseNumeroMonetario(extrairTextoElemento(tcMensal));
  if (locacao?.valorMensal !== undefined) {
    preencherCelulaSimples(doc, tcMensal, formatarMoedaBrl(mensal), { negrito: true });
  }

  const anual =
    locacao?.valorAnual !== undefined
      ? parseNumeroMonetario(locacao.valorAnual)
      : Math.round((mensal * 12 + Number.EPSILON) * 100) / 100;
  if (mensal > 0 || locacao?.valorAnual !== undefined) {
    preencherCelulaSimples(doc, tcAnual, formatarMoedaBrl(anual), { negrito: true });
  }
}

/**
 * Remove word/comments*.xml, relacionamentos/content-types de comentário e marcas de comentário no XML.
 */
async function removerComentarios(zip: JSZip) {
  const parser = new DOMParser();
  const serializer = new XMLSerializer();

  const arquivosComentario = Object.keys(zip.files).filter((nome) => /^word\/comments.*\.xml$/i.test(nome));
  for (const nome of arquivosComentario) {
    zip.remove(nome);
  }

  const contentTypes = zip.file("[Content_Types].xml");
  if (contentTypes) {
    const ctDoc = parser.parseFromString(await contentTypes.async("string"), "text/xml");
    const overrides = Array.from(ctDoc.getElementsByTagName("Override"));
    for (const ov of overrides) {
      const partName = ov.getAttribute("PartName") ?? "";
      if (/\/comments/i.test(partName)) {
        ov.parentNode?.removeChild(ov);
      }
    }
    zip.file("[Content_Types].xml", serializer.serializeToString(ctDoc));
  }

  const relFiles = Object.keys(zip.files).filter((nome) => /^word\/_rels\/.*\.rels$/i.test(nome));
  for (const relName of relFiles) {
    const file = zip.file(relName);
    if (!file) continue;
    const relDoc = parser.parseFromString(await file.async("string"), "text/xml");
    const rels = Array.from(relDoc.getElementsByTagName("Relationship"));
    let alterado = false;
    for (const rel of rels) {
      const target = rel.getAttribute("Target") ?? "";
      const type = rel.getAttribute("Type") ?? "";
      if (/comments/i.test(target) || /comments/i.test(type)) {
        rel.parentNode?.removeChild(rel);
        alterado = true;
      }
    }
    if (alterado) {
      zip.file(relName, serializer.serializeToString(relDoc));
    }
  }

  const xmlTargets = Object.keys(zip.files).filter((nome) =>
    /^word\/(document|header\d+|footer\d+)\.xml$/i.test(nome),
  );
  for (const xmlName of xmlTargets) {
    const file = zip.file(xmlName);
    if (!file) continue;
    const xmlStr = await file.async("string");
    if (!/comment(RangeStart|RangeEnd|Reference)/i.test(xmlStr)) continue;
    const doc = parser.parseFromString(xmlStr, "text/xml");
    limparMarcasComentarioNoDom(doc);
    zip.file(xmlName, serializer.serializeToString(doc));
  }
}

function limparMarcasComentarioNoDom(doc: Document) {
  for (const tag of ["commentRangeStart", "commentRangeEnd", "commentReference"]) {
    const elems = Array.from(doc.getElementsByTagNameNS(W_NS, tag));
    for (const el of elems) {
      const parent = el.parentNode;
      if (!parent) continue;
      parent.removeChild(el);
      if (tag === "commentReference" && parent.nodeType === 1) {
        const pEl = parent as Element;
        const ln = pEl.localName ?? pEl.nodeName.replace(/^[^:]+:/, "");
        if (ln === "r") {
          const restantes = childElements(pEl).filter(
            (c) => (c.localName ?? c.nodeName.replace(/^[^:]+:/, "")) !== "rPr",
          );
          if (restantes.length === 0) {
            pEl.parentNode?.removeChild(pEl);
          }
        }
      }
    }
  }
}

function isolarParteTrGeral(body: Element, parte: "bens" | "servicos") {
  const filhos = childElements(body);
  const idxServicos = filhos.findIndex((el) => {
    const ln = el.localName ?? el.nodeName.replace(/^[^:]+:/, "");
    return ln === "p" && extrairTextoElemento(el).startsWith("TERMO DE REFERÊNCIA DE SERVIÇOS");
  });
  if (idxServicos === -1) return;

  const idxSectPr = filhos.findIndex((el) => {
    const ln = el.localName ?? el.nodeName.replace(/^[^:]+:/, "");
    return ln === "sectPr";
  });
  const fimServicos = idxSectPr === -1 ? filhos.length : idxSectPr;

  if (parte === "bens") {
    for (let i = idxServicos; i < fimServicos; i++) {
      body.removeChild(filhos[i]);
    }
    // Remove a quebra de página no último parágrafo da Parte 1 para não gerar página em branco.
    for (let i = idxServicos - 1; i >= 0; i--) {
      const el = filhos[i];
      const ln = el.localName ?? el.nodeName.replace(/^[^:]+:/, "");
      if (ln === "p") {
        for (const r of childElements(el, "r")) {
          for (const br of childElements(r, "br")) {
            if (br.getAttributeNS(W_NS, "type") === "page" || br.getAttribute("w:type") === "page") {
              r.removeChild(br);
            }
          }
          if (childElements(r).every((c) => (c.localName ?? c.nodeName.replace(/^[^:]+:/, "")) === "rPr")) {
            el.removeChild(r);
          }
        }
        break;
      }
    }
  } else {
    for (let i = 0; i < idxServicos; i++) {
      body.removeChild(filhos[i]);
    }
  }
}

function aplicarMetadados(
  doc: Document,
  json: ModeloJson,
  nodes: Map<string, Element>,
  modelo: ModeloPge,
  metadados?: z.infer<typeof MetadadosSchema>,
) {
  if (!metadados) return;

  for (const bloco of json.blocos) {
    if (bloco.tipo === "titulo" && metadados.numeroDocumento && /^ESTUDO TÉCNICO PRELIMINAR Nº/i.test(bloco.texto)) {
      const p = resolverElementoAlvo(nodes, bloco.caminho_xml);
      if (p) {
        const novo = /^ESTUDO/i.test(metadados.numeroDocumento)
          ? metadados.numeroDocumento
          : `ESTUDO TÉCNICO PRELIMINAR Nº ${metadados.numeroDocumento}`;
        substituirTextoParagrafo(doc, p, novo);
      }
      continue;
    }

    if (bloco.tipo !== "campo") continue;
    const p = resolverElementoAlvo(nodes, bloco.caminho_xml);
    if (!p) continue;

    if (metadados.pae && /^PAE\s+n[º°]/i.test(bloco.texto)) {
      preencherParagrafoCampo(doc, p, bloco, metadados.pae, modelo);
    } else if ((metadados.memorando ?? metadados.numeroDocumento) && /^Memorando\s+n[º°]/i.test(bloco.texto)) {
      preencherParagrafoCampo(doc, p, bloco, metadados.memorando ?? metadados.numeroDocumento!, modelo);
    } else if ((metadados.unidadeCompras ?? metadados.orgao) && /^À\s+\.\.\./.test(bloco.texto)) {
      preencherParagrafoCampo(doc, p, bloco, metadados.unidadeCompras ?? metadados.orgao!, modelo);
    } else if (metadados.cidadeData && /^Cidade\s*\(/i.test(bloco.texto)) {
      preencherParagrafoCampo(doc, p, bloco, metadados.cidadeData, modelo);
    } else if (metadados.servidor && bloco.texto === "Nome do Servidor") {
      preencherParagrafoCampo(doc, p, bloco, metadados.servidor, modelo);
    } else if (metadados.cargoMatricula && bloco.texto === "Cargo e matrícula") {
      preencherParagrafoCampo(doc, p, bloco, metadados.cargoMatricula, modelo);
    } else if (metadados.assinatura && bloco.texto === "(Assinatura)") {
      preencherParagrafoCampo(doc, p, bloco, metadados.assinatura, modelo);
    }
  }
}

function derivarEntradaDeResultado(entrada: ExportarDocxInput, modelo: ModeloPge): {
  metadados: NonNullable<z.infer<typeof MetadadosSchema>>;
  campos: Record<string, string | boolean>;
  acrescimos: AcrescimoDocx[];
} {
  const dados = entrada.dados ?? {};
  const metadados: NonNullable<z.infer<typeof MetadadosSchema>> = {
    ...(dados.orgao ? { orgao: dados.orgao, unidadeCompras: dados.orgao } : {}),
    ...(entrada.metadados ?? {}),
  };
  const campos: Record<string, string | boolean> = { ...(entrada.campos ?? {}) };
  const acrescimos: AcrescimoDocx[] = [...(entrada.acrescimos ?? [])];

  if (modelo === "documento-de-formalizacao-da-demanda") {
    if (dados.necessidade || dados.objeto) {
      campos["/w:document/w:body/w:p[4]"] ??= [dados.objeto, dados.necessidade].filter(Boolean).join(" — ");
    }
    if (dados.quantidade) campos["/w:document/w:body/w:p[5]"] ??= dados.quantidade;
    if (dados.prazo) campos["/w:document/w:body/w:p[6]"] ??= dados.prazo;
  } else if (modelo === "estudo-tecnico-preliminar") {
    if (dados.necessidade) campos["1.1"] ??= dados.necessidade;
    if (dados.objeto) campos["4.1"] ??= dados.objeto;
    if (dados.quantidade) campos["5.2"] ??= dados.quantidade;
    if (dados.pca) {
      campos["/w:document/w:body/w:tbl[1]/w:tr[94]/w:tc[2]/w:p[1]"] ??= true;
      campos["/w:document/w:body/w:tbl[1]/w:tr[94]/w:tc[3]/w:p[1]"] ??= dados.pca;
    }
  } else if (modelo === "termo-de-referencia-bens" || modelo === "termo-de-referencia-servicos") {
    const tbl = modelo === "termo-de-referencia-bens" ? "tbl[1]" : "tbl[2]";
    if (dados.necessidade) {
      const pathMotivo =
        modelo === "termo-de-referencia-bens"
          ? `/w:document/w:body/w:${tbl}/w:tr[13]/w:tc[2]/w:p[1]`
          : `/w:document/w:body/w:${tbl}/w:tr[12]/w:tc[2]/w:p[1]`;
      campos[pathMotivo] ??= dados.necessidade;
    }
    if (dados.local && modelo === "termo-de-referencia-bens") {
      campos[`/w:document/w:body/w:${tbl}/w:tr[66]/w:tc[2]/w:p[1]`] ??= `O bem deve ser entregue em ${dados.local}.`;
    }
  }

  if (entrada.resultado && acrescimos.length === 0) {
    for (const sec of entrada.resultado.secoes) {
      const texto = sec.paragrafos.map((p) => p.texto.trim()).filter(Boolean).join("\n\n");
      if (!texto) continue;
      const fontes = Array.from(new Set(sec.paragrafos.flatMap((p) => p.fontes ?? [])));
      acrescimos.push({
        secao: sec.id,
        texto,
        fontes: fontes.length > 0 ? fontes : undefined,
      });
    }
  }

  return { metadados, campos, acrescimos };
}

/**
 * Gera um arquivo .docx válido partindo do modelo original da PGE em `data/modelos-pge/originais/`.
 */
export async function gerarDocxPge(entrada: ExportarDocxInput): Promise<{ buffer: Buffer; modelo: ModeloPge; arquivoSugerido: string }> {
  const modelo = resolverModeloPge(entrada.modelo, entrada.submodelo);
  if (!modelo) {
    throw new Error(`Modelo da PGE desconhecido: ${entrada.modelo}`);
  }

  const cfg = CONFIG_MODELOS[modelo];
  const json = obterModeloJson(modelo);
  const docxPath = path.join(ORIGINAIS_DIR, cfg.arquivoDocx);
  const zip = await JSZip.loadAsync(fs.readFileSync(docxPath));

  // Remove notas de revisão internas da PGE mantendo cabeçalhos, rodapés, estilos e numeração.
  await removerComentarios(zip);

  const docFile = zip.file("word/document.xml");
  if (!docFile) throw new Error("word/document.xml ausente no modelo original.");
  const parser = new DOMParser();
  const doc = parser.parseFromString(await docFile.async("string"), "text/xml");
  const body = doc.getElementsByTagNameNS(W_NS, "body")[0];
  if (!body) throw new Error("<w:body> não encontrado em word/document.xml.");

  // Indexa todos os caminhos ANTES de inserir parágrafos extras ou isolar metade do TR.
  const nodes = indexarCaminhosXml(body);

  const { metadados, campos, acrescimos } = derivarEntradaDeResultado(entrada, modelo);

  // 1. Metadados padrão (PAE, Memorando, Órgão, Cidade/Data, Servidor, Cargo)
  aplicarMetadados(doc, json, nodes, modelo, metadados);

  // 2. Campos explícitos (por caminho_xml exato ou referência de seção)
  const camposPorCaminho = new Map(json.blocos.filter((b) => b.tipo === "campo").map((b) => [b.caminho_xml, b]));
  for (const [chave, valor] of Object.entries(campos)) {
    if (ehCelulaSecao13Etp(modelo, chave)) continue;

    let blocoAlvo = camposPorCaminho.get(chave);
    if (!blocoAlvo) {
      const caminhoResolvido = encontrarAlvoPorSecao(json, chave);
      if (caminhoResolvido) blocoAlvo = camposPorCaminho.get(caminhoResolvido);
    }
    if (!blocoAlvo || ehCelulaSecao13Etp(modelo, blocoAlvo.caminho_xml)) continue;

    const p = resolverElementoAlvo(nodes, blocoAlvo.caminho_xml);
    if (p) preencherParagrafoCampo(doc, p, blocoAlvo, valor, modelo);
  }

  // 3. Tabelas de itens/preços + cálculo/correção obrigatória de totais no servidor
  const itens = entrada.itens ?? entrada.tabelaPrecos;
  if (modelo === "estudo-tecnico-preliminar") {
    aplicarTabelaPrecosEtp(doc, body, itens);
  } else if (
    modelo === "termo-de-referencia-bens" ||
    modelo === "termo-de-referencia-servicos" ||
    modelo === "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra" ||
    modelo === "termo-de-referencia-servicos-de-engenharia"
  ) {
    const tbls = childElements(body, "tbl");
    const tblAlvo = modelo === "termo-de-referencia-servicos" ? tbls[1] : tbls[0];
    if (tblAlvo) aplicarTabelaItensTr(doc, tblAlvo, itens);
  } else if (modelo === "termo-de-referencia-locacao-de-imoveis") {
    aplicarValoresLocacao(doc, body, entrada.locacao);
  }

  // 4. Inserção de acréscimos da IA em parágrafos marcados "Acréscimo" (sem remover parágrafos do modelo)
  const cursorInsercao = new Map<Element, Element>();
  for (const acr of acrescimos) {
    const caminhoAlvo =
      (acr.alvo && nodes.has(acr.alvo) ? acr.alvo : null) ??
      (acr.secao ? encontrarAlvoPorSecao(json, acr.secao) : null) ??
      encontrarAncoraPadraoFimCorpo(json);
    if (!caminhoAlvo || ehCelulaSecao13Etp(modelo, caminhoAlvo)) continue;

    const baseAncora = resolverElementoAlvo(nodes, caminhoAlvo);
    if (!baseAncora || !baseAncora.parentNode) continue;

    const paragrafosTexto = acr.texto
      .split(/\n{2,}/)
      .map((s) => s.trim())
      .filter(Boolean);
    let ancoraAtual = cursorInsercao.get(baseAncora) ?? baseAncora;
    for (let i = 0; i < paragrafosTexto.length; i++) {
      const novoP = criarParagrafoAcrescimo(
        doc,
        baseAncora,
        paragrafosTexto[i],
        i === 0 ? acr.titulo : undefined,
        i === paragrafosTexto.length - 1 ? acr.fontes : undefined,
      );
      baseAncora.parentNode.insertBefore(novoP, ancoraAtual.nextSibling);
      ancoraAtual = novoP;
    }
    cursorInsercao.set(baseAncora, ancoraAtual);
  }

  // 5. Isolamento da parte aplicável de termo-de-referencia.docx (após todas as resoluções de XPath)
  if (cfg.parteTr) {
    isolarParteTrGeral(body, cfg.parteTr);
  }

  const serializer = new XMLSerializer();
  zip.file("word/document.xml", serializer.serializeToString(doc));

  const buffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  return { buffer, modelo, arquivoSugerido: `${modelo}.docx` };
}

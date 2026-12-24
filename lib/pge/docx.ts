// Motor de preenchimento dos modelos .docx da PGE.
// Regra de ouro: nada do modelo é apagado. O sistema só marca opções (☐ → ☒), completa trechos a
// preencher e acrescenta parágrafos. Se um texto da IA não preservar a parte fixa de um parágrafo,
// o original fica e o texto entra num parágrafo novo logo abaixo.
import { readFile } from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";
import { DOMParser, XMLSerializer, type Document, type Element, type Node } from "@xmldom/xmldom";
import type { ModeloPge } from "@/lib/pge/modelos";

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

export type TipoParagrafo = "fixo" | "campo" | "vazio" | "opcao" | "tabela-itens";

export type Paragrafo = { id: string; tipo: TipoParagrafo; texto: string };

export type Item = { descricao: string; unidade: string; quantidade: number; valorUnitario?: number | null };

export type Edicoes = {
  marcar: string[];
  preencher: { id: string; texto: string }[];
  itens: Item[];
};

// Trechos que indicam algo a preencher no modelo.
const MARCADORES = [
  /\bxxx\/\d{4}/i,
  /\d{1,2} de [a-zç]+ de \d{4}/i,
  /\.\.\./,
  /…/,
  /\(preencher aqui\)/i,
  /\((?=[^)]*\b(indicar|expor|justificar|especificar|descrever|caso|preencher|informar|aquisição, fornecimento|contrato de|unidade de compras)\b)[^)]*\)/i,
  /(?<![\p{L}\d])(X|Y|N|XX|nnn|xxx)(?![\p{L}\d])/u,
  /XXhYYm/,
  /aaaa\/nnnn/,
  /^Cidade \((PA|UF)\)/,
  /^Nome do (Servidor|Responsável)$/,
  /^Cargo e matrícula$/,
  /^\(Assinatura\)$/,
  /:\s*$/,
];

const CAIXAS = /[☐☒]/;

function el(no: Node | null): Element | null {
  return no && no.nodeType === 1 ? (no as Element) : null;
}

function filhos(e: Element, nome: string): Element[] {
  const r: Element[] = [];
  for (let n = e.firstChild; n; n = n.nextSibling) {
    const x = el(n);
    if (x && x.localName === nome && x.namespaceURI === W) r.push(x);
  }
  return r;
}

function todos(e: Element | Document, nome: string): Element[] {
  return Array.from(e.getElementsByTagNameNS(W, nome)) as Element[];
}

function textoDe(p: Element): string {
  return todos(p, "t").map((t) => t.textContent ?? "").join("");
}

function ancestral(e: Element, nome: string): Element | null {
  let n = e.parentNode;
  while (n) {
    const x = el(n);
    if (x && x.localName === nome) return x;
    n = n.parentNode;
  }
  return null;
}

export function temMarcador(texto: string): boolean {
  return MARCADORES.some((r) => r.test(texto));
}

// Linha de cabeçalho de tabela de itens (Descrição + Qtd/Quantidade).
function ehCabecalhoItens(tr: Element): boolean {
  const cels = filhos(tr, "tc").map((c) => textoDe(c).trim().toLowerCase());
  return cels.some((c) => c.startsWith("descrição")) && cels.some((c) => c === "qtd" || c.startsWith("quantidade"));
}

export class DocumentoPge {
  private constructor(
    private zip: JSZip,
    private doc: Document,
  ) {}

  static async abrir(modelo: ModeloPge) {
    const buf = await readFile(path.join(process.cwd(), "data", "modelos-pge", "originais", modelo.arquivo));
    const zip = await JSZip.loadAsync(buf);
    const xml = await zip.file("word/document.xml")!.async("string");
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    const d = new DocumentoPge(zip, doc);
    d.removerComentarios();
    if (modelo.parte) d.isolarParte(modelo.parte);
    if (modelo.repetirTabela) d.repetirPrimeiraTabela(modelo.repetirTabela);
    return d;
  }

  private get corpo(): Element {
    return todos(this.doc, "body")[0];
  }

  private paragrafosXml(): Element[] {
    return todos(this.corpo, "p");
  }

  // Remove só as marcas de comentários internos de revisão da PGE (não são texto do modelo).
  private removerComentarios() {
    for (const nome of ["commentRangeStart", "commentRangeEnd", "commentReference"]) {
      for (const e of todos(this.doc, nome)) {
        const alvo = nome === "commentReference" && el(e.parentNode)?.localName === "r" ? (e.parentNode as Element) : e;
        alvo.parentNode?.removeChild(alvo);
      }
    }
  }

  // termo-de-referencia.docx: Parte 1 = bens comuns, Parte 2 = serviços sem mão de obra.
  private isolarParte(parte: "bens" | "servicos") {
    const corpo = this.corpo;
    const nos = Array.from(corpo.childNodes).map(el).filter((x): x is Element => !!x && x.localName !== "sectPr");
    const inicio2 = nos.findIndex((n) => n.localName === "p" && /^TERMO DE REFERÊNCIA DE SERVIÇOS/i.test(textoDe(n).trim()));
    if (inicio2 < 0) return;
    const remover = parte === "bens" ? nos.slice(inicio2) : nos.slice(0, inicio2);
    for (const n of remover) corpo.removeChild(n);
  }

  // Análise de riscos: a matriz do modelo vale para um risco; repete-se para N riscos.
  private repetirPrimeiraTabela(vezes: number) {
    const tbl = filhos(this.corpo, "tbl")[0];
    if (!tbl) return;
    let depois: Node = tbl;
    for (let i = 1; i < vezes; i++) {
      const sep = this.doc.createElementNS(W, "w:p");
      const copia = tbl.cloneNode(true);
      this.corpo.insertBefore(sep, depois.nextSibling);
      this.corpo.insertBefore(copia, sep.nextSibling);
      depois = copia;
    }
  }

  private linhasItens(): { cabecalho: Element; dados: Element[]; total: Element | null }[] {
    const r: { cabecalho: Element; dados: Element[]; total: Element | null }[] = [];
    for (const tr of todos(this.corpo, "tr")) {
      if (!ehCabecalhoItens(tr)) continue;
      const tbl = tr.parentNode as Element;
      const linhas = filhos(tbl, "tr");
      const i = linhas.indexOf(tr);
      // Em vários modelos a tabela de itens está dentro da mesma tabela do formulário: os dados vão
      // até a linha de total ou até a próxima seção numerada / linha de célula única.
      const nCab = filhos(tr, "tc").length;
      const dados: Element[] = [];
      let total: Element | null = null;
      for (const l of linhas.slice(i + 1)) {
        const t = textoDe(l).trim();
        if (/^(valor global estimado|valor total|total)/i.test(t)) {
          total = l;
          break;
        }
        if (/^\d+(\.\d+)*\s*[-–]/.test(t) || (nCab > 2 && filhos(l, "tc").length <= 1)) break;
        dados.push(l);
      }
      r.push({ cabecalho: tr, dados, total });
    }
    return r;
  }

  private classificar(p: Element, idsItens: Set<Element>): TipoParagrafo {
    const tr = ancestral(p, "tr");
    if (tr && idsItens.has(tr)) return "tabela-itens";
    const texto = textoDe(p).trim();
    const tc = ancestral(p, "tc");
    if (tc) {
      const primeiro = textoDe(filhos(tc, "p")[0] ?? tc).trim();
      if (/^(nota explicativa|instrução de preenchimento)/i.test(primeiro)) return "fixo";
    }
    if (/^(nota explicativa|instrução de preenchimento)/i.test(texto)) return "fixo";
    if (CAIXAS.test(texto)) return "opcao";
    if (!texto) return tc ? "vazio" : "fixo";
    return temMarcador(texto) ? "campo" : "fixo";
  }

  // Lista ordenada de parágrafos com ids estáveis (p0, p1, ...) para a IA.
  paragrafos(): Paragrafo[] {
    const itens = new Set<Element>();
    for (const t of this.linhasItens()) {
      itens.add(t.cabecalho);
      t.dados.forEach((d) => itens.add(d));
      if (t.total) itens.add(t.total);
    }
    return this.paragrafosXml().map((p, i) => ({ id: `p${i}`, tipo: this.classificar(p, itens), texto: textoDe(p) }));
  }

  temTabelaItens(): boolean {
    return this.linhasItens().length > 0;
  }

  private definirTexto(p: Element, texto: string, destacarPendencias = true) {
    const runs = filhos(p, "r");
    // Usa a formatação do trecho com mais texto (evita herdar a fonte da caixa ☐ ou de um "X" em negrito).
    const tam = (r: Element) => todos(r, "t").reduce((n, t) => n + (t.textContent ?? "").replace(/[☐☒]/g, "").length, 0);
    const base = [...runs].sort((a, b) => tam(b) - tam(a))[0];
    const rPr = base ? filhos(base, "rPr")[0] : undefined;
    for (const r of runs) p.removeChild(r);
    // Também tira hiperlinks/campos simples que carreguem texto antigo.
    for (const h of filhos(p, "hyperlink")) p.removeChild(h);
    const partes = destacarPendencias ? texto.split(/(\[A COMPLETAR[^\]]*\])/) : [texto];
    for (const parte of partes) {
      if (!parte) continue;
      const r = this.doc.createElementNS(W, "w:r");
      const pr = rPr ? (rPr.cloneNode(true) as Element) : this.doc.createElementNS(W, "w:rPr");
      if (/^\[A COMPLETAR/.test(parte)) {
        const hl = this.doc.createElementNS(W, "w:highlight");
        hl.setAttributeNS(W, "w:val", "yellow");
        pr.appendChild(hl);
      }
      if (pr.childNodes.length) r.appendChild(pr);
      const t = this.doc.createElementNS(W, "w:t");
      t.setAttribute("xml:space", "preserve");
      t.appendChild(this.doc.createTextNode(parte));
      r.appendChild(t);
      p.appendChild(r);
    }
  }

  private inserirDepois(p: Element, texto: string) {
    const novo = p.cloneNode(true) as Element;
    p.parentNode!.insertBefore(novo, p.nextSibling);
    this.definirTexto(novo, texto);
  }

  private marcarCaixa(p: Element) {
    for (const t of todos(p, "t")) {
      const s = t.textContent ?? "";
      if (s.includes("☐")) {
        t.textContent = s.replace("☐", "☒");
        return;
      }
    }
    // Algumas caixas são símbolos (w:sym) em vez de texto.
    for (const s of todos(p, "sym")) {
      s.setAttributeNS(W, "w:char", "F078");
      return;
    }
  }

  private preencherItens(itens: Item[]) {
    const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    for (const tabela of this.linhasItens()) {
      const cab = filhos(tabela.cabecalho, "tc").map((c) => textoDe(c).trim().toLowerCase());
      const col = (teste: (c: string) => boolean) => cab.findIndex(teste);
      const cDesc = col((c) => c.startsWith("descrição"));
      const cUnd = col((c) => c === "und" || c.startsWith("unidade"));
      const cQtd = col((c) => c === "qtd" || c.startsWith("quantidade"));
      const cUnit = col((c) => c.includes("unit"));
      const cTot = col((c) => c === "total" || c.startsWith("valor total"));
      const cItem = col((c) => c === "item");
      let soma = 0;
      let algumValor = false;
      tabela.dados.forEach((linha, i) => {
        const it = itens[i];
        if (!it) return;
        const cels = filhos(linha, "tc");
        // Linhas com células mescladas (lote) podem ter menos colunas: alinha pela direita.
        const desloc = cab.length - cels.length;
        const cel = (c: number) => (c >= 0 && cels[c - desloc] ? cels[c - desloc] : null);
        const escrever = (c: number, txt: string) => {
          const x = cel(c);
          if (!x) return;
          const p = filhos(x, "p")[0];
          if (p) this.definirTexto(p, txt);
        };
        if (cItem >= 0 && !textoDe(cel(cItem) ?? linha).trim()) escrever(cItem, String(i + 1));
        escrever(cDesc, it.descricao);
        escrever(cUnd, it.unidade);
        escrever(cQtd, it.quantidade.toLocaleString("pt-BR"));
        if (it.valorUnitario != null && it.valorUnitario > 0) {
          const tot = it.valorUnitario * it.quantidade;
          soma += tot;
          algumValor = true;
          escrever(cUnit, moeda(it.valorUnitario));
          escrever(cTot, moeda(tot));
        }
      });
      if (tabela.total && algumValor) {
        const ps = todos(tabela.total, "p").filter((p) => /R\$/.test(textoDe(p)));
        if (ps.length) this.definirTexto(ps[ps.length - 1], moeda(soma));
      }
    }
  }

  aplicar(ed: Edicoes): { aplicadas: number; acrescimos: number; ignoradas: string[] } {
    const ps = this.paragrafosXml();
    const info = this.paragrafos();
    const porId = new Map(info.map((p, i) => [p.id, { el: ps[i], ...p }]));
    const ignoradas: string[] = [];
    let aplicadas = 0;
    let acrescimos = 0;

    // Itens primeiro não muda ids: só reescreve texto dentro de parágrafos existentes.
    const marcar = new Set(ed.marcar);
    for (const id of marcar) {
      const p = porId.get(id);
      if (!p || p.tipo !== "opcao") {
        ignoradas.push(id);
        continue;
      }
      this.marcarCaixa(p.el);
      aplicadas++;
    }

    // Inserções de parágrafos novos são feitas do fim para o começo para não deslocar nada.
    const preencher = [...ed.preencher].sort((a, b) => Number(b.id.slice(1)) - Number(a.id.slice(1)));
    for (const { id, texto } of preencher) {
      const p = porId.get(id);
      const limpo = texto.replace(/^\s*[☐☒]\s*/, "").trim();
      if (!p || !limpo || p.tipo === "fixo" || p.tipo === "tabela-itens") {
        ignoradas.push(id);
        continue;
      }
      if (p.tipo === "vazio") {
        this.definirTexto(p.el, limpo);
        aplicadas++;
        continue;
      }
      const original = p.texto;
      const caixa = p.tipo === "opcao" ? (marcar.has(id) ? "☒ " : "☐ ") : "";
      const semCaixa = original.replace(/^\s*[☐☒]\s*/, "");
      if (preservaFixo(semCaixa, limpo)) {
        this.definirTexto(p.el, caixa + limpo);
        aplicadas++;
      } else {
        this.inserirDepois(p.el, limpo);
        acrescimos++;
      }
    }

    if (ed.itens.length) this.preencherItens(ed.itens);
    return { aplicadas, acrescimos, ignoradas };
  }

  async gerar(): Promise<Buffer> {
    const xml = new XMLSerializer().serializeToString(this.doc);
    this.zip.file("word/document.xml", xml);
    // Remove o arquivo de comentários e suas referências.
    const comentarios = Object.keys(this.zip.files).filter((f) => /^word\/comments.*\.xml$/.test(f));
    for (const f of comentarios) this.zip.remove(f);
    if (comentarios.length) {
      const rels = this.zip.file("word/_rels/document.xml.rels");
      if (rels) this.zip.file("word/_rels/document.xml.rels", (await rels.async("string")).replace(/<Relationship[^>]*comments[^>]*\/>/g, ""));
      const ct = this.zip.file("[Content_Types].xml");
      if (ct) this.zip.file("[Content_Types].xml", (await ct.async("string")).replace(/<Override[^>]*comments[^>]*\/>/g, ""));
    }
    return this.zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  }

  textoCompleto(): string {
    return this.paragrafosXml().map(textoDe).join("\n");
  }
}

// A parte fixa do parágrafo (tudo que não é marcador) precisa continuar no texto novo.
export function preservaFixo(original: string, novo: string): boolean {
  const norm = (s: string) => s.replace(/\s+/g, " ").replace(/[“”]/g, '"').trim().toLowerCase();
  let esqueleto = original;
  for (const r of MARCADORES) esqueleto = esqueleto.replace(new RegExp(r.source, r.flags.includes("g") ? r.flags : r.flags + "g"), "\u0000");
  const pedacos = esqueleto
    .split("\u0000")
    .map(norm)
    .map((s) => s.replace(/^[\s,.;:]+|[\s,.;:]+$/g, ""))
    .filter((s) => s.length >= 4);
  const alvo = norm(novo);
  return pedacos.every((p) => alvo.includes(p));
}

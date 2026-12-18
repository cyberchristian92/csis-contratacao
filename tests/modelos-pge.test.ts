import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { describe, expect, it } from "vitest";

type TipoBloco = "titulo" | "texto_fixo" | "campo" | "tabela";

interface BlocoModelo {
  tipo: TipoBloco;
  nivel: number;
  texto: string;
  caminho_xml: string;
}

interface ModeloJson {
  modelo: string;
  arquivoOriginal: string;
  blocos: BlocoModelo[];
}

const MODELOS_DIR = path.join(process.cwd(), "data", "modelos-pge");
const ORIGINAIS_DIR = path.join(MODELOS_DIR, "originais");

const MODELOS_ESPERADOS = [
  "analise-de-riscos",
  "documento-de-formalizacao-da-demanda",
  "estudo-tecnico-preliminar",
  "termo-de-referencia",
  "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra",
  "termo-de-referencia-locacao-de-imoveis",
  "termo-de-referencia-servicos-de-engenharia",
];

function lerEntradaZip(zipPath: string, targetName: string): string {
  const buf = fs.readFileSync(zipPath);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) throw new Error(`EOCD não encontrado em ${zipPath}`);

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  let cdOffset = buf.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < totalEntries; i++) {
    if (buf.readUInt32LE(cdOffset) !== 0x02014b50) {
      throw new Error(`Cabeçalho central inválido em ${zipPath}`);
    }
    const method = buf.readUInt16LE(cdOffset + 10);
    const compSize = buf.readUInt32LE(cdOffset + 20);
    const nameLen = buf.readUInt16LE(cdOffset + 28);
    const extraLen = buf.readUInt16LE(cdOffset + 30);
    const commentLen = buf.readUInt16LE(cdOffset + 32);
    const localOffset = buf.readUInt32LE(cdOffset + 42);
    const name = buf.toString("utf8", cdOffset + 46, cdOffset + 46 + nameLen);

    if (name === targetName) {
      const localNameLen = buf.readUInt16LE(localOffset + 26);
      const localExtraLen = buf.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + localNameLen + localExtraLen;
      const compressed = buf.subarray(dataStart, dataStart + compSize);
      if (method === 0) return compressed.toString("utf8");
      if (method === 8) return zlib.inflateRawSync(compressed).toString("utf8");
      throw new Error(`Método ZIP não suportado (${method}) para ${targetName}`);
    }
    cdOffset += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error(`Entrada ${targetName} não encontrada em ${zipPath}`);
}

function decodificarEntidades(xmlText: string): string {
  return xmlText
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)));
}

function normalizarTexto(s: string): string {
  return s
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]*\n[ \t]*/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function extrairTextoParagrafo(pXml: string): string {
  const partes: string[] = [];
  const tokenRe = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab(?:\s[^>]*)?\/>|<w:br(?:\s[^>]*)?\/>/g;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(pXml)) !== null) {
    if (m[1] !== undefined) partes.push(decodificarEntidades(m[1]));
    else if (m[0].startsWith("<w:tab")) partes.push("\t");
    else partes.push("\n");
  }
  return normalizarTexto(partes.join(""));
}

interface XmlNodeInfo {
  order: number;
  text: string;
}

/**
 * Percorre `<w:body>` na ordem do documento XML e indexa cada caminho (`w:p`, `w:tbl`, `w:tc`)
 * com sua posição ordinal para validar existência e preservação da ordem no JSON.
 */
function indexarDocumentXml(documentXml: string): {
  nodes: Map<string, XmlNodeInfo>;
  nonEmptyParagraphs: Array<{ xpath: string; tcXpath?: string; text: string }>;
} {
  const bodyMatch = documentXml.match(/<w:body>([\s\S]*)<\/w:body>/);
  if (!bodyMatch) throw new Error("Elemento <w:body> não encontrado");
  const body = bodyMatch[1];

  const nodes = new Map<string, XmlNodeInfo>();
  const nonEmptyParagraphs: Array<{ xpath: string; tcXpath?: string; text: string }> = [];
  let order = 0;

  const findMatchingClose = (src: string, startTagEnd: number, tag: string): number => {
    const openTok = `<${tag}`;
    const closeTok = `</${tag}>`;
    let depth = 1;
    let pos = startTagEnd;
    while (depth > 0 && pos < src.length) {
      const nextOpen = src.indexOf(openTok, pos);
      const nextClose = src.indexOf(closeTok, pos);
      if (nextClose === -1) throw new Error(`Fechamento </${tag}> não encontrado`);
      if (nextOpen !== -1 && nextOpen < nextClose) {
        const after = src[nextOpen + openTok.length];
        if (after === ">" || after === " " || after === "/") {
          const gt = src.indexOf(">", nextOpen);
          if (gt !== -1 && src[gt - 1] !== "/") depth++;
          pos = gt + 1;
        } else {
          pos = nextOpen + openTok.length;
        }
      } else {
        depth--;
        pos = nextClose + closeTok.length;
      }
    }
    return pos;
  };

  const iterChildElements = (container: string, targetTag: string): string[] => {
    const items: string[] = [];
    let pos = 0;
    const prefix = `<${targetTag}`;
    while (pos < container.length) {
      const idx = container.indexOf(prefix, pos);
      if (idx === -1) break;
      const after = container[idx + prefix.length];
      if (after !== ">" && after !== " " && after !== "/") {
        pos = idx + prefix.length;
        continue;
      }
      const gt = container.indexOf(">", idx);
      if (gt === -1) break;
      if (container[gt - 1] === "/") {
        items.push(container.slice(idx, gt + 1));
        pos = gt + 1;
      } else {
        const end = findMatchingClose(container, gt + 1, targetTag);
        items.push(container.slice(idx, end));
        pos = end;
      }
    }
    return items;
  };

  let pIdx = 0;
  let tblIdx = 0;
  let pos = 0;

  while (pos < body.length) {
    const lt = body.indexOf("<w:", pos);
    if (lt === -1) break;
    const gt = body.indexOf(">", lt);
    if (gt === -1) break;
    const tagMatch = body.slice(lt + 1, gt).match(/^([^\s/>]+)/);
    const tag = tagMatch?.[1];
    if (!tag) {
      pos = gt + 1;
      continue;
    }
    const selfClosing = body[gt - 1] === "/";
    const end = selfClosing ? gt + 1 : findMatchingClose(body, gt + 1, tag);
    const fragment = body.slice(lt, end);
    pos = end;

    if (tag === "w:p") {
      pIdx++;
      const xpath = `/w:document/w:body/w:p[${pIdx}]`;
      const text = extrairTextoParagrafo(fragment);
      nodes.set(xpath, { order: ++order, text });
      if (text) nonEmptyParagraphs.push({ xpath, text });
    } else if (tag === "w:tbl") {
      tblIdx++;
      const tblXpath = `/w:document/w:body/w:tbl[${tblIdx}]`;
      nodes.set(tblXpath, { order: ++order, text: "" });

      const trs = iterChildElements(fragment.slice(fragment.indexOf(">") + 1, -"</w:tbl>".length), "w:tr");
      trs.forEach((trXml, rZero) => {
        const trXpath = `${tblXpath}/w:tr[${rZero + 1}]`;
        const tcs = iterChildElements(trXml.slice(trXml.indexOf(">") + 1, -"</w:tr>".length), "w:tc");
        tcs.forEach((tcXml, cZero) => {
          const tcXpath = `${trXpath}/w:tc[${cZero + 1}]`;
          const tcOrder = ++order;
          const ps = iterChildElements(tcXml.slice(tcXml.indexOf(">") + 1, -"</w:tc>".length), "w:p");
          const tcTexts: string[] = [];
          ps.forEach((pXml, pZero) => {
            const pXpath = `${tcXpath}/w:p[${pZero + 1}]`;
            const text = extrairTextoParagrafo(pXml);
            nodes.set(pXpath, { order: ++order, text });
            if (text) {
              tcTexts.push(text);
              nonEmptyParagraphs.push({ xpath: pXpath, tcXpath, text });
            }
          });
          nodes.set(tcXpath, { order: tcOrder, text: normalizarTexto(tcTexts.join(" ")) });
        });
      });
    }
  }

  return { nodes, nonEmptyParagraphs };
}

describe("modelos da PGE extraídos para JSON", () => {
  it("contém todos os 7 modelos e originais .docx", () => {
    for (const nome of MODELOS_ESPERADOS) {
      expect(fs.existsSync(path.join(MODELOS_DIR, `${nome}.json`)), `JSON ${nome}`).toBe(true);
      expect(fs.existsSync(path.join(ORIGINAIS_DIR, `${nome}.docx`)), `DOCX ${nome}`).toBe(true);
    }
  });

  for (const nome of MODELOS_ESPERADOS) {
    it(`${nome}: tem >0 blocos, campos válidos e preserva a ordem e todo o conteúdo do .docx original`, () => {
      const json: ModeloJson = JSON.parse(
        fs.readFileSync(path.join(MODELOS_DIR, `${nome}.json`), "utf8"),
      );
      expect(json.modelo).toBe(nome);
      expect(json.arquivoOriginal).toBe(`${nome}.docx`);
      expect(Array.isArray(json.blocos)).toBe(true);
      expect(json.blocos.length).toBeGreaterThan(0);

      const docXml = lerEntradaZip(path.join(ORIGINAIS_DIR, `${nome}.docx`), "word/document.xml");
      const { nodes, nonEmptyParagraphs } = indexarDocumentXml(docXml);

      const tiposValidos = new Set<TipoBloco>(["titulo", "texto_fixo", "campo", "tabela"]);
      let ordemAnterior = -1;

      for (const bloco of json.blocos) {
        expect(tiposValidos.has(bloco.tipo), `${nome}: tipo inválido ${bloco.tipo}`).toBe(true);
        expect(Number.isInteger(bloco.nivel) && bloco.nivel >= 1).toBe(true);
        expect(typeof bloco.texto).toBe("string");
        expect(bloco.caminho_xml.startsWith("/w:document/w:body/")).toBe(true);

        const node = nodes.get(bloco.caminho_xml);
        expect(node, `${nome}: caminho_xml ausente no XML: ${bloco.caminho_xml}`).toBeDefined();
        expect(
          node!.order,
          `${nome}: bloco fora de ordem em ${bloco.caminho_xml}`,
        ).toBeGreaterThanOrEqual(ordemAnterior);
        ordemAnterior = node!.order;
      }

      // Garante que nenhum parágrafo não-vazio do .docx original foi perdido e todos aparecem na mesma ordem
      const blocosPorCaminho = new Map<string, BlocoModelo[]>();
      for (const b of json.blocos) {
        const list = blocosPorCaminho.get(b.caminho_xml) ?? [];
        list.push(b);
        blocosPorCaminho.set(b.caminho_xml, list);
      }

      let cursorBloco = 0;
      for (const p of nonEmptyParagraphs) {
        const encontrados =
          blocosPorCaminho.get(p.xpath) ??
          (p.tcXpath ? blocosPorCaminho.get(p.tcXpath) : undefined);
        expect(
          encontrados && encontrados.length > 0,
          `${nome}: parágrafo perdido (${p.xpath}): ${p.text}`,
        ).toBe(true);

        const textoCombinado = encontrados!.map((b) => b.texto).join(" ");
        expect(textoCombinado).toContain(p.text);

        const idxNoJson = json.blocos.indexOf(encontrados![0], cursorBloco);
        const idxAtual = idxNoJson !== -1 ? idxNoJson : json.blocos.indexOf(encontrados![0]);
        expect(idxAtual).toBeGreaterThanOrEqual(cursorBloco);
        cursorBloco = idxAtual;
      }
    });
  }
});

import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { describe, expect, it, vi } from "vitest";
import * as sessaoMod from "@/lib/sessao";
import {
  gerarDocxPge,
  MODELOS_PGE,
  obterModeloJson,
  type ExportarDocxInput,
  type ModeloPge,
} from "@/lib/docx-pge";
import { POST as postExportar } from "@/app/api/exportar/route";

const ORIGINAIS_DIR = path.join(process.cwd(), "data", "modelos-pge", "originais");

function extrairParagrafosEmOrdem(documentXml: string): string[] {
  const doc = new DOMParser().parseFromString(documentXml, "text/xml");
  const body = doc.getElementsByTagName("w:body")[0];
  if (!body) throw new Error("<w:body> ausente");

  const out: string[] = [];

  const extrairTextoP = (p: Element): string => {
    const partes: string[] = [];
    const walk = (n: Node) => {
      if (n.nodeType === 1) {
        const el = n as Element;
        const ln = el.localName ?? el.nodeName.replace(/^[^:]+:/, "");
        if (ln === "t") {
          partes.push(el.textContent ?? "");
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
      for (let c = n.firstChild; c; c = c.nextSibling) walk(c);
    };
    walk(p);
    return partes
      .join("")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]*\n[ \t]*/g, " ")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
  };

  const percorrer = (node: Node) => {
    for (let c = node.firstChild; c; c = c.nextSibling) {
      if (c.nodeType !== 1) continue;
      const el = c as Element;
      const ln = el.localName ?? el.nodeName.replace(/^[^:]+:/, "");
      if (ln === "p") {
        out.push(extrairTextoP(el));
      } else {
        percorrer(el);
      }
    }
  };

  percorrer(body);
  return out;
}

const ENTRADAS_EXEMPLO: Record<ModeloPge, ExportarDocxInput> = {
  "analise-de-riscos": {
    modelo: "analise-de-riscos",
    metadados: {
      pae: "2026/1042",
      cidadeData: "Belém (PA), 18 de dezembro de 2026.",
      servidor: "Maria Silva",
      cargoMatricula: "Analista de Licitações — Mat. 12345",
      assinatura: "Assinado eletronicamente",
    },
    campos: {
      "/w:document/w:body/w:tbl[1]/w:tr[2]/w:tc[1]/w:p[2]": "Atraso na entrega dos equipamentos de informática.",
      "/w:document/w:body/w:tbl[1]/w:tr[2]/w:tc[2]/w:p[2]": true,
      "/w:document/w:body/w:tbl[1]/w:tr[3]/w:tc[3]/w:p[1]": true,
      "/w:document/w:body/w:tbl[1]/w:tr[2]/w:tc[4]/w:p[2]": "Comprometimento da continuidade dos atendimentos.",
      "/w:document/w:body/w:tbl[1]/w:tr[6]/w:tc[2]/w:p[2]": "Estabelecer cronograma de entregas parciais com multa moratória.",
      "/w:document/w:body/w:tbl[1]/w:tr[6]/w:tc[3]/w:p[2]": "Gestor do Contrato",
      "/w:document/w:body/w:tbl[1]/w:tr[7]/w:tc[2]/w:p[2]": "Acionar fornecedor remanescente do cadastro de reserva.",
      "/w:document/w:body/w:tbl[1]/w:tr[7]/w:tc[3]/w:p[2]": "Fiscal Técnico",
    },
    acrescimos: [
      {
        titulo: "Risco adicional de mercado",
        texto: "Variação cambial pode impactar insumos importados durante a execução contratual.",
        fontes: ["L14133.art18_X"],
      },
    ],
  },
  "documento-de-formalizacao-da-demanda": {
    modelo: "documento-de-formalizacao-da-demanda",
    metadados: {
      memorando: "042/2026-DIRAD",
      unidadeCompras: "Diretoria de Administração e Compras",
      cidadeData: "Belém (PA), 18 de dezembro de 2026.",
      servidor: "João Pereira",
      cargoMatricula: "Coordenador Administrativo — Mat. 54321",
      assinatura: "Assinado eletronicamente",
    },
    campos: {
      "/w:document/w:body/w:p[4]": "aquisição de estações de trabalho para modernização do parque tecnológico",
      "/w:document/w:body/w:p[5]": "60 unidades em entrega única anual",
      "/w:document/w:body/w:p[6]": "30 de março de 2027, considerando que os equipamentos atuais possuem mais de 7 anos de uso",
      "/w:document/w:body/w:p[8]": true,
    },
    acrescimos: [
      {
        titulo: "Alinhamento estratégico",
        texto: "A demanda integra o Plano Diretor de Tecnologia da Informação do órgão.",
        fontes: ["L14133.art18_I"],
      },
    ],
  },
  "estudo-tecnico-preliminar": {
    modelo: "estudo-tecnico-preliminar",
    metadados: {
      numeroDocumento: "15/2026",
      pae: "2026/1042",
      cidadeData: "Belém (PA), 18 de dezembro de 2026.",
      servidor: "Ana Costa",
      cargoMatricula: "Integrante Técnico — Mat. 98765",
    },
    campos: {
      "1.1": "Substituição de equipamentos obsoletos das unidades regionais.",
      "/w:document/w:body/w:tbl[1]/w:tr[6]/w:tc[2]/w:p[1]": true,
      "/w:document/w:body/w:tbl[1]/w:tr[6]/w:tc[3]/w:p[1]": true,
      "2.2": "A aquisição direta com garantia on-site mostrou-se mais econômica que a locação em 48 meses.",
      "4.1": "Aquisição de microcomputadores corporativos e monitores LED.",
      "5.2": "Estimativa baseada no levantamento de postos ativos nas 12 regionais.",
      "13": "Tentativa indevida de sobrescrever seção 13",
      "/w:document/w:body/w:tbl[1]/w:tr[113]/w:tc[1]/w:p[1]": "Também não deve sobrescrever",
      "/w:document/w:body/w:tbl[1]/w:tr[114]/w:tc[2]/w:p[1]": true,
    },
    itens: [
      { item: 1, descricao: "Microcomputador corporativo i7", valorUnitario: 4500.5, quantidade: 20 },
      { item: 2, descricao: "Monitor LED 24 polegadas", valorUnitario: 950.25, quantidade: 40 },
    ],
    acrescimos: [
      {
        secao: "1.1",
        titulo: "Fundamentação",
        texto: "A contratação observa o princípio do planejamento e a eficiência operacional.",
        fontes: ["L14133.art18_par1_I"],
      },
      {
        secao: "13",
        titulo: "Conclusão da equipe",
        texto: "Declara-se a viabilidade técnica e econômica da contratação.",
        fontes: ["L14133.art18_par1_XIII"],
      },
    ],
  },
  "termo-de-referencia-bens": {
    modelo: "termo-de-referencia-bens",
    metadados: {
      pae: "2026/1042",
      cidadeData: "Belém (PA), 18 de dezembro de 2026.",
      servidor: "Carlos Souza",
      cargoMatricula: "Pregoeiro — Mat. 11223",
    },
    campos: {
      "3.1": "Renovação dos equipamentos das salas de atendimento ao cidadão.",
      "/w:document/w:body/w:tbl[1]/w:tr[16]/w:tc[1]/w:p[1]": true,
      "/w:document/w:body/w:tbl[1]/w:tr[19]/w:tc[2]/w:p[1]": true,
    },
    itens: [
      { lote: 1, item: 1, descricao: "Notebook corporativo 16GB RAM", codigoSimas: "100234", unidade: "Und", quantidade: 10, valorUnitario: 5200 },
      { item: 2, descricao: "Mochila para notebook 15.6", codigoSimas: "100235", unidade: "Und", quantidade: 10, valorUnitario: 180.5 },
    ],
    acrescimos: [
      {
        secao: "3.1",
        titulo: "Critérios de aceitação",
        texto: "Os equipamentos devem ser entregues novos, lacrados e com garantia mínima de 36 meses.",
        fontes: ["L14133.art6_XXIII"],
      },
    ],
  },
  "termo-de-referencia-servicos": {
    modelo: "termo-de-referencia-servicos",
    metadados: {
      pae: "2026/2088",
      cidadeData: "Belém (PA), 18 de dezembro de 2026.",
      servidor: "Fernanda Lima",
      cargoMatricula: "Chefe de Divisão — Mat. 33445",
    },
    campos: {
      "3.1": "Manutenção preventiva e corretiva dos equipamentos de climatização.",
    },
    itens: [
      { lote: 1, item: 1, descricao: "Manutenção preventiva mensal de split", codigoSimas: "200501", unidade: "Serv", quantidade: 12, valorUnitario: 1500 },
      { item: 2, descricao: "Higienização semestral de dutos", codigoSimas: "200502", unidade: "Serv", quantidade: 2, valorUnitario: 3200 },
    ],
    acrescimos: [
      {
        secao: "3.1",
        titulo: "Escopo técnico",
        texto: "Inclui emissão de relatório fotográfico e ART após cada intervenção.",
        fontes: ["L14133.art6_XXIII"],
      },
    ],
  },
  "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra": {
    modelo: "termo-de-referencia-dedicacao-exclusiva-de-mao-de-obra",
    metadados: {
      pae: "2026/3010",
      cidadeData: "Belém (PA), 18 de dezembro de 2026.",
      servidor: "Roberto Alves",
      cargoMatricula: "Gestor de Contratos — Mat. 44556",
    },
    campos: {
      "3.1": "Disponibilização contínua de postos de vigilância patrimonial desarmada.",
      "/w:document/w:body/w:tbl[1]/w:tr[16]/w:tc[2]/w:p[1]": true,
    },
    itens: [
      { lote: 1, item: 1, descricao: "Posto de vigilante diurno 12x36", codigoSimas: "300101", unidade: "Posto", quantidade: 4, valorUnitario: 8500 },
      { item: 2, descricao: "Posto de vigilante noturno 12x36", codigoSimas: "300102", unidade: "Posto", quantidade: 4, valorUnitario: 9400 },
    ],
    acrescimos: [
      {
        secao: "3.1",
        titulo: "Convenção coletiva",
        texto: "Os salários-base seguirão a CCT vigente do sindicato da categoria no Estado do Pará.",
      },
    ],
  },
  "termo-de-referencia-locacao-de-imoveis": {
    modelo: "termo-de-referencia-locacao-de-imoveis",
    metadados: {
      pae: "2026/4050",
      cidadeData: "Belém (PA), 18 de dezembro de 2026.",
      servidor: "Patrícia Mendes",
      cargoMatricula: "Diretora de Infraestrutura — Mat. 55667",
    },
    campos: {
      "/w:document/w:body/w:tbl[1]/w:tr[3]/w:tc[2]/w:p[1]":
        "O objeto do contrato é a locação de imóvel para funcionamento da Procuradoria Regional no Município de Santarém, no Estado do Pará.",
      "/w:document/w:body/w:tbl[1]/w:tr[4]/w:tc[2]/w:p[1]": "Imóvel comercial térreo com acessibilidade e estacionamento.",
      "/w:document/w:body/w:tbl[1]/w:tr[5]/w:tc[2]/w:p[1]": "Av. Tapajós, nº 500, Centro, Santarém/PA.",
      "/w:document/w:body/w:tbl[1]/w:tr[6]/w:tc[2]/w:p[1]": "420 m² de área construída.",
      "2.1": "Necessidade de instalação da sede regional em localização acessível ao público.",
      "/w:document/w:body/w:tbl[1]/w:tr[14]/w:tc[2]/w:p[2]": true,
      "/w:document/w:body/w:tbl[1]/w:tr[17]/w:tc[2]/w:p[1]": true,
    },
    locacao: {
      valorMensal: 15000,
    },
    acrescimos: [
      {
        secao: "2.1",
        titulo: "Laudo de avaliação",
        texto: "Valor compatível com laudo oficial de avaliação emitido pelo órgão competente.",
        fontes: ["L14133.art74_V"],
      },
    ],
  },
  "termo-de-referencia-servicos-de-engenharia": {
    modelo: "termo-de-referencia-servicos-de-engenharia",
    metadados: {
      pae: "2026/5090",
      cidadeData: "Belém (PA), 18 de dezembro de 2026.",
      servidor: "Eng. Marcos Teixeira",
      cargoMatricula: "Engenheiro Civil — CREA-PA 99887",
    },
    campos: {
      "3.1": "Reforma da cobertura e adequação elétrica do prédio anexo.",
      "/w:document/w:body/w:tbl[1]/w:tr[15]/w:tc[2]/w:p[1]": true,
    },
    itens: [
      { lote: 1, item: 1, descricao: "Substituição de telhamento termoacústico", codigoSimas: "400101", unidade: "m²", quantidade: 350, valorUnitario: 240 },
      { item: 2, descricao: "Readequação do quadro geral de distribuição", codigoSimas: "400102", unidade: "Und", quantidade: 1, valorUnitario: 18500 },
    ],
    acrescimos: [
      {
        secao: "3.1",
        titulo: "BDI e encargos",
        texto: "Planilha orçamentária elaborada com referência SINAPI vigente e BDI detalhado.",
      },
    ],
  },
};

describe("gerador .docx a partir dos modelos da PGE (Tarefa B)", () => {
  for (const modelo of MODELOS_PGE) {
    it(`${modelo}: preenche campos, insere acréscimos e preserva todo texto_fixo na mesma ordem`, async () => {
      const entrada = ENTRADAS_EXEMPLO[modelo];
      const { buffer, modelo: modeloResolvido } = await gerarDocxPge(entrada);
      expect(modeloResolvido).toBe(modelo);
      expect(buffer.length).toBeGreaterThan(1000);

      const zipOut = await JSZip.loadAsync(buffer);
      const docXml = await zipOut.file("word/document.xml")?.async("string");
      expect(docXml).toBeDefined();

      // Cabeçalhos e rodapés do original permanecem no .docx gerado
      const json = obterModeloJson(modelo);
      const zipOrig = await JSZip.loadAsync(fs.readFileSync(path.join(ORIGINAIS_DIR, json.arquivoOriginal)));
      const hdrFtrOrig = Object.keys(zipOrig.files).filter((n) => /^word\/(header|footer)\d+\.xml$/i.test(n));
      expect(hdrFtrOrig.length).toBeGreaterThan(0);
      for (const arq of hdrFtrOrig) {
        expect(zipOut.file(arq), `${modelo}: ${arq} ausente`).not.toBeNull();
      }

      // Comentários internos da PGE são removidos
      const arquivosComentario = Object.keys(zipOut.files).filter((n) => /^word\/comments.*\.xml$/i.test(n));
      expect(arquivosComentario).toEqual([]);
      expect(docXml).not.toMatch(/comment(RangeStart|RangeEnd|Reference)/i);

      // Todo texto_fixo do JSON aparece no .docx final, na mesma ordem
      const paragrafos = extrairParagrafosEmOrdem(docXml!);
      const textosFixos = json.blocos.filter((b) => b.tipo === "texto_fixo");
      expect(textosFixos.length).toBeGreaterThan(0);

      let cursor = 0;
      for (const bloco of textosFixos) {
        let encontrado = -1;
        for (let i = cursor; i < paragrafos.length; i++) {
          if (paragrafos[i] === bloco.texto || paragrafos[i].includes(bloco.texto)) {
            encontrado = i;
            break;
          }
        }
        expect(
          encontrado,
          `${modelo}: texto_fixo ausente ou fora de ordem após índice ${cursor}: "${bloco.texto}" (${bloco.caminho_xml})`,
        ).toBeGreaterThanOrEqual(cursor);
        cursor = encontrado + 1;
      }

      // Acréscimo inserido com marcação explícita
      const textoTodo = paragrafos.join("\n");
      expect(textoTodo).toContain("Acréscimo");
      expect(textoTodo).toContain(entrada.acrescimos![0].texto);
      expect(textoTodo).toContain(entrada.metadados!.servidor!);
    });
  }

  it("termo-de-referencia-bens e termo-de-referencia-servicos isolam apenas a parte aplicável", async () => {
    const bens = await gerarDocxPge(ENTRADAS_EXEMPLO["termo-de-referencia-bens"]);
    const xmlBens = await (await JSZip.loadAsync(bens.buffer)).file("word/document.xml")!.async("string");
    const txtBens = extrairParagrafosEmOrdem(xmlBens).join("\n");
    expect(txtBens).toContain("TERMO DE REFERÊNCIA DE BENS COMUNS");
    expect(txtBens).not.toContain("TERMO DE REFERÊNCIA DE SERVIÇOS SEM MÃO-DE-OBRA E SEM PRORROGAÇÃO");

    const servicos = await gerarDocxPge(ENTRADAS_EXEMPLO["termo-de-referencia-servicos"]);
    const xmlServ = await (await JSZip.loadAsync(servicos.buffer)).file("word/document.xml")!.async("string");
    const txtServ = extrairParagrafosEmOrdem(xmlServ).join("\n");
    expect(txtServ).toContain("TERMO DE REFERÊNCIA DE SERVIÇOS SEM MÃO-DE-OBRA E SEM PRORROGAÇÃO");
    expect(txtServ).not.toContain("TERMO DE REFERÊNCIA DE BENS COMUNS");
  });

  it("ETP: mantém célula da seção 13 intacta, preserva erro literal do original e calcula totais da tabela 6.2", async () => {
    const { buffer } = await gerarDocxPge(ENTRADAS_EXEMPLO["estudo-tecnico-preliminar"]);
    const xml = await (await JSZip.loadAsync(buffer)).file("word/document.xml")!.async("string");
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    const tbl = doc.getElementsByTagName("w:tbl")[0];
    const trs = Array.from(tbl.childNodes).filter((n) => n.nodeName === "w:tr") as Element[];

    // Seção 13 (tr[113], índice 112) permanece vazia/intacta
    const tr113Texto = (trs[112].textContent ?? "").trim();
    expect(tr113Texto).toBe("");

    // Texto com erro de digitação do original permanece literal (item 3.9: Lei nº 12.035/2010)
    const paragrafos = extrairParagrafosEmOrdem(xml);
    expect(paragrafos.join("\n")).toContain("Lei nº 12.035/2010");

    // Tabela 6.2: (4500.50 * 20) + (950.25 * 40) = 90010 + 38010 = 128020 -> R$ 128.020,00
    const trItem1 = trs[75].textContent ?? "";
    const trItem2 = trs[76].textContent ?? "";
    const trTotal = trs[80].textContent ?? "";
    expect(trItem1).toContain("R$ 90.010,00");
    expect(trItem2).toContain("R$ 38.010,00");
    expect(trTotal).toContain("TOTAL");
    expect(trTotal).toContain("R$ 128.020,00");
  });

  it("TR Engenharia remove word/comments.xml e preserva erros literais do modelo original", async () => {
    const { buffer } = await gerarDocxPge(ENTRADAS_EXEMPLO["termo-de-referencia-servicos-de-engenharia"]);
    const zip = await JSZip.loadAsync(buffer);
    expect(zip.file("word/comments.xml")).toBeNull();
    const ctXml = await zip.file("[Content_Types].xml")!.async("string");
    expect(ctXml).not.toContain("comments.xml");
    const relsXml = await zip.file("word/_rels/document.xml.rels")!.async("string");
    expect(relsXml).not.toContain("comments.xml");

    const docXml = await zip.file("word/document.xml")!.async("string");
    const texto = extrairParagrafosEmOrdem(docXml).join("\n");
    expect(texto).toContain("medicação");
    expect(texto).toContain("Lei 14.133/2011");
  });

  it("TR Locação calcula VALOR ANUAL ESTIMADO automaticamente a partir do valor mensal", async () => {
    const { buffer } = await gerarDocxPge(ENTRADAS_EXEMPLO["termo-de-referencia-locacao-de-imoveis"]);
    const xml = await (await JSZip.loadAsync(buffer)).file("word/document.xml")!.async("string");
    const texto = extrairParagrafosEmOrdem(xml).join("\n");
    expect(texto).toContain("R$ 15.000,00");
    expect(texto).toContain("R$ 180.000,00");
  });

  it("rota POST /api/exportar exige autenticação (401), retorna .docx válido (200) e rejeita modelo inválido (400)", async () => {
    const reqUnauth = new Request("http://localhost/api/exportar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(ENTRADAS_EXEMPLO["documento-de-formalizacao-da-demanda"]),
    });
    const resUnauth = await postExportar(reqUnauth);
    expect(resUnauth.status).toBe(401);

    const spy = vi.spyOn(sessaoMod, "exigirSessaoApi").mockResolvedValue({
      ok: true,
      sessao: {} as never,
      usuario: {
        id: "u-teste",
        nome: "Servidor Teste",
        email: "teste@csis.local",
        role: "user",
        perfil: "Planejamento",
        orgao: "CSIS",
        ehAdmin: false,
        podeEditar: true,
        podeAssinar: true,
      },
    });

    try {
      const reqOk = new Request("http://localhost/api/exportar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(ENTRADAS_EXEMPLO["documento-de-formalizacao-da-demanda"]),
      });
      const resOk = await postExportar(reqOk);
      expect(resOk.status).toBe(200);
      expect(resOk.headers.get("content-type")).toBe(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      );
      const bytes = Buffer.from(await resOk.arrayBuffer());
      const zip = await JSZip.loadAsync(bytes);
      expect(zip.file("word/document.xml")).not.toBeNull();

      const reqBad = new Request("http://localhost/api/exportar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ modelo: "modelo-inexistente" }),
      });
      const resBad = await postExportar(reqBad);
      expect(resBad.status).toBe(400);
    } finally {
      spy.mockRestore();
    }
  });
});

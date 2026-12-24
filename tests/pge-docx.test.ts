import { describe, expect, test } from "vitest";
import JSZip from "jszip";
import { DocumentoPge, preservaFixo } from "@/lib/pge/docx";
import { MODELOS_PGE, modeloPge } from "@/lib/pge/modelos";
import { corrigirFicha, type Ficha } from "@/lib/pge/ia";

function textoXml(xml: string) {
  return [...xml.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
}

describe("modelos da PGE", () => {
  test.each(MODELOS_PGE.map((m) => [m.id]))("%s abre, lista campos e gera .docx válido sem perder texto fixo", async (id) => {
    const m = modeloPge(id)!;
    const doc = await DocumentoPge.abrir(m);
    const ps = doc.paragrafos();
    expect(ps.length).toBeGreaterThan(10);
    expect(ps.some((p) => p.tipo === "campo" || p.tipo === "opcao")).toBe(true);
    const fixos = ps.filter((p) => p.tipo === "fixo" && p.texto.trim().length > 20).map((p) => p.texto);
    // Preenche todo campo com um texto que destrói a parte fixa: o motor deve acrescentar, não apagar.
    const preencher = ps.filter((p) => p.tipo === "campo").map((p) => ({ id: p.id, texto: "TEXTO NOVO" }));
    const marcar = ps.filter((p) => p.tipo === "opcao").slice(0, 3).map((p) => p.id);
    doc.aplicar({ marcar, preencher, itens: [{ descricao: "Item teste", unidade: "un", quantidade: 10, valorUnitario: 2.5 }] });
    const buf = await doc.gerar();
    const zip = await JSZip.loadAsync(buf);
    const xml = await zip.file("word/document.xml")!.async("string");
    const texto = textoXml(xml).replace(/&quot;/g, '"').replace(/&amp;/g, "&");
    for (const f of fixos) expect(texto).toContain(f.slice(0, 60).replace(/&/g, "&"));
    expect(texto).toContain("☒");
    expect(Object.keys(zip.files).some((f) => f.includes("comments"))).toBe(false);
  });

  test("TR de bens isola só a Parte 1 e preenche a tabela com totais", async () => {
    const doc = await DocumentoPge.abrir(modeloPge("tr-bens")!);
    expect(doc.textoCompleto()).toContain("TERMO DE REFERÊNCIA DE BENS COMUNS");
    expect(doc.textoCompleto()).not.toContain("TERMO DE REFERÊNCIA DE SERVIÇOS");
    doc.aplicar({ marcar: [], preencher: [], itens: [{ descricao: "Água mineral, garrafão 20 L", unidade: "garrafão", quantidade: 240, valorUnitario: 15 }] });
    const t = doc.textoCompleto();
    expect(t).toContain("Água mineral, garrafão 20 L");
    expect(t).toMatch(/R\$\s?3\.600,00/);
  });

  test("análise de riscos repete a matriz para vários riscos", async () => {
    const doc = await DocumentoPge.abrir(modeloPge("riscos")!);
    expect(doc.paragrafos().filter((p) => p.texto === "☐ Baixa.").length).toBe(5);
  });

  test("DFD: completa o trecho e mantém a parte fixa", async () => {
    const doc = await DocumentoPge.abrir(modeloPge("dfd")!);
    const ps = doc.paragrafos();
    const p = ps.find((x) => x.texto.startsWith("Solicito"))!;
    const pca = ps.find((x) => x.texto.includes("não há Plano"))!;
    const r = doc.aplicar({
      marcar: [pca.id],
      preencher: [{ id: p.id, texto: "Solicito que seja providenciada a solução para o fornecimento de água potável aos servidores." }],
      itens: [],
    });
    expect(r.aplicadas).toBe(2);
    expect(doc.textoCompleto()).toContain("Solicito que seja providenciada a solução para o fornecimento de água potável");
    expect(doc.textoCompleto()).toContain("☒ ainda não há Plano");
  });
});

test("preservaFixo", () => {
  expect(preservaFixo("Estimo que o quantitativo necessário é de ... (indicar a quantidade x periodicidade).", "Estimo que o quantitativo necessário é de 240 garrafões por ano.")).toBe(true);
  expect(preservaFixo("Estimo que o quantitativo necessário é de ... (indicar a quantidade x periodicidade).", "240 garrafões.")).toBe(false);
});

test("modalidade: dispensa acima do limite vira pregão", () => {
  const base: Ficha = {
    objetoResumido: "x", descricaoDetalhada: "x", itens: [{ descricao: "x", unidade: "un", quantidade: 10000, valorUnitario: 10 }],
    origemValor: "informado", justificativaNecessidade: "", memoriaCalculo: "", naturezaComum: true, modalidade: "dispensa_valor",
    fundamentacaoModalidade: "", criterioJulgamento: "menor_preco", exclusivaMeEpp: false, parcelamento: "", entrega: "", prazoContrato: "",
    garantiaContratual: "", sustentabilidade: "", riscos: [], pendencias: [],
  };
  expect(corrigirFicha(base).modalidade).toBe("pregao_eletronico");
  expect(corrigirFicha({ ...base, itens: [{ ...base.itens[0], quantidade: 100 }] }).modalidade).toBe("dispensa_valor");
});

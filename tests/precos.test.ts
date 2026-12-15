import { describe, expect, it } from "vitest";
import papelPa from "@/data/precos/comprasgov_pesquisa_preco_papel_pdm19746_pa_50.json";
import { calcularResumo, gerarMemoriaCalculoMarkdown, normalizarCotacoes, type CotacaoBruta } from "@/lib/precos";

describe("motor de pesquisa de preços", () => {
  it("detecta automaticamente item divergente no snapshot real do PDM 19746 (A3 461821 vs A4 461819)", () => {
    const cotacoes = normalizarCotacoes(papelPa.resultado as CotacaoBruta[], 461819);
    const divergente = cotacoes.find((c) => c.codigoItem === 461821);
    expect(divergente).toBeDefined();
    expect(divergente?.situacao).toBe("descartada");
    expect(divergente?.motivoDescarte).toBe("item_divergente");
  });

  it("descarta outliers excessivos e inexequíveis e calcula média, mediana e CV", () => {
    const amostra: CotacaoBruta[] = [
      { idCompraItem: "1", codigoItemCatalogo: 100, precoUnitario: 20, nomeOrgao: "Org A" },
      { idCompraItem: "2", codigoItemCatalogo: 100, precoUnitario: 21, nomeOrgao: "Org B" },
      { idCompraItem: "3", codigoItemCatalogo: 100, precoUnitario: 22, nomeOrgao: "Org C" },
      { idCompraItem: "4", codigoItemCatalogo: 100, precoUnitario: 20.5, nomeOrgao: "Org D" },
      { idCompraItem: "5", codigoItemCatalogo: 100, precoUnitario: 95, nomeOrgao: "Org E" },
      { idCompraItem: "6", codigoItemCatalogo: 100, precoUnitario: 2, nomeOrgao: "Org F" },
    ];
    const norm = normalizarCotacoes(amostra, 100);
    expect(norm.find((c) => c.id === "5")?.motivoDescarte).toBe("excessivo");
    expect(norm.find((c) => c.id === "6")?.motivoDescarte).toBe("inexequivel");

    const resumo = calcularResumo(norm, 1000, "mediana");
    expect(resumo.validas).toBe(4);
    expect(resumo.descartadas).toBe(2);
    expect(resumo.mediana).toBeCloseTo(20.75, 2);
    expect(resumo.valorEstimadoTotal).toBeCloseTo(20750, 2);
  });

  it("gera memória de cálculo em Markdown com cotações válidas e descartadas", () => {
    const norm = normalizarCotacoes(
      [
        { idCompraItem: "1", codigoItemCatalogo: 100, precoUnitario: 10, nomeOrgao: "IOEPA" },
        { idCompraItem: "2", codigoItemCatalogo: 999, precoUnitario: 50, nomeOrgao: "Outro" },
      ],
      100,
    );
    const resumo = calcularResumo(norm, 10, "mediana");
    const md = gerarMemoriaCalculoMarkdown({
      objeto: "Papel A4",
      codigoCatmat: "100",
      resumo,
      cotacoes: norm,
      metodo: "mediana",
    });
    expect(md).toContain("Memória de Cálculo");
    expect(md).toContain("IOEPA");
    expect(md).toContain("Item divergente do CATMAT pesquisado");
  });
});

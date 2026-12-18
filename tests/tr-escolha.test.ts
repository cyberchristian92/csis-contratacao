import { describe, expect, it } from "vitest";
import { obterArtefato, ARTEFATOS_TR_POR_TIPO_CONTRATACAO } from "@/lib/artefatos";
import { sugerirTipoContratacao, TIPOS_CONTRATACAO } from "@/lib/tr-escolha";
import { obterModeloPge } from "@/app/(app)/gerar/exportar";

describe("escolha automática do TR da PGE", () => {
  it("cobre todos os 5 tipos de contratação e seus modelos PGE", () => {
    expect(TIPOS_CONTRATACAO).toHaveLength(5);
    for (const item of TIPOS_CONTRATACAO) {
      const art = ARTEFATOS_TR_POR_TIPO_CONTRATACAO[item.id];
      expect(art.modeloPge).toBe(item.modeloPge);
      expect(art.secoes.length).toBeGreaterThan(0);
      expect(obterModeloPge("tr", item.id)).toBe(item.modeloPge);
    }
  });

  it("sugere o modelo correto conforme palavras do objeto", () => {
    expect(sugerirTipoContratacao("Aquisição de papel offset A4 75g").tipo).toBe("bens_comuns");
    expect(sugerirTipoContratacao("Serviço de suporte técnico e capacitação de servidores").tipo).toBe("servicos_comuns");
    expect(sugerirTipoContratacao("Locação de imóvel para sede regional no município").tipo).toBe("locacao_imovel");
    expect(sugerirTipoContratacao("Obra de reforma e ampliação da cobertura predial").tipo).toBe("engenharia");
    expect(sugerirTipoContratacao("Vigilância patrimonial terceirizada com dedicação exclusiva").tipo).toBe(
      "dedicacao_exclusiva",
    );
  });

  it("diferencia locação de imóvel de locação de equipamentos/veículos", () => {
    expect(sugerirTipoContratacao("Locação de veículos utilitários para fiscalização").tipo).toBe("servicos_comuns");
  });

  it("resolve dinamicamente o artefato TR escolhido", () => {
    const art = obterArtefato("tr", "locacao_imovel");
    expect(art.modeloPge).toBe("termo-de-referencia-locacao-de-imoveis");
    expect(art.baseLegal).toContain("L14133.art74-V");
  });
});

import { describe, expect, it } from "vitest";
import { verificarDocumento, verificarParagrafo } from "@/lib/citacoes";

const infos = new Set(["INFO.objeto", "INFO.quantidade"]);

describe("verificação de citações", () => {
  it("aceita dispositivo existente e dado informado", () => {
    const p = verificarParagrafo({ texto: "x", fontes: ["L14133.art18-p1-IV", "INFO.quantidade"] }, infos);
    expect(p.status).toBe("misto");
    expect(p.descartadas).toEqual([]);
  });

  it("descarta dispositivo inventado e campo não informado", () => {
    const p = verificarParagrafo({ texto: "x", fontes: ["L14133.art999", "INFO.valor", "Súmula 247/TCU"] }, infos);
    expect(p.status).toBe("sem_fonte");
    expect(p.descartadas).toHaveLength(3);
  });

  it("calcula a cobertura do documento", () => {
    const { relatorio } = verificarDocumento(
      [{ id: "s", paragrafos: [{ texto: "a", fontes: ["L14133.art23"] }, { texto: "b", fontes: [] }] }],
      infos,
    );
    expect(relatorio).toMatchObject({ totalParagrafos: 2, semFonte: 1, coberturaPercentual: 50 });
  });
});

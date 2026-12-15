import { describe, expect, it } from "vitest";
import { buscar } from "@/lib/busca";
import { ARTEFATOS } from "@/lib/artefatos";
import { buscarDispositivo, DISPOSITIVOS } from "@/lib/corpus";

describe("base legal", () => {
  it("tem ids únicos", () => {
    expect(new Set(DISPOSITIVOS.map((d) => d.id)).size).toBe(DISPOSITIVOS.length);
  });

  it("toda base legal citada pelos artefatos existe no corpus", () => {
    for (const a of Object.values(ARTEFATOS)) {
      for (const id of [...a.baseLegal, ...a.secoes.flatMap((s) => s.baseLegal)]) {
        expect(buscarDispositivo(id), `${a.tipo}: ${id}`).toBeDefined();
      }
    }
  });

  it("o ETP tem os 13 elementos e marca os 5 obrigatórios do § 2º", () => {
    expect(ARTEFATOS.etp.secoes).toHaveLength(13);
    expect(ARTEFATOS.etp.secoes.filter((s) => s.obrigatoria).map((s) => s.id)).toEqual(["etp-I", "etp-IV", "etp-VI", "etp-VIII", "etp-XIII"]);
  });
});

describe("busca", () => {
  it("encontra parcelamento", () => {
    const ids = buscar("justificativa do parcelamento em lotes").map((r) => r.dispositivo.id);
    expect(ids.slice(0, 5).some((id) => id.startsWith("L14133.art40-p2") || id === "L14133.art18-p1-VIII")).toBe(true);
  });

  it("encontra pesquisa de preços no PNCP", () => {
    const ids = buscar("pesquisa de preços mediana painel PNCP").map((r) => r.dispositivo.id);
    expect(ids[0]).toBe("L14133.art23-p1-I");
  });
});

describe("lei completa", () => {
  it("tem todos os artigos de 1 a 194", () => {
    const arts = new Set(DISPOSITIVOS.map((d) => d.id.match(/^L14133\.art(\d+)/)?.[1]).filter(Boolean).map(Number));
    for (let i = 1; i <= 194; i++) expect(arts.has(i), `art. ${i}`).toBe(true);
  });

  it("marca valores em reais como sujeitos à atualização do art. 182", () => {
    expect(buscarDispositivo("L14133.art75-II")?.observacao).toMatch(/art\. 182/);
  });
});

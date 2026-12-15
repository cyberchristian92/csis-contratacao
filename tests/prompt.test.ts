import { describe, expect, it } from "vitest";
import { montarPrompt } from "@/lib/gerar";

describe("prompt", () => {
  it("inclui dados informados como INFO e a base legal literal", () => {
    const { prompt, system } = montarPrompt({ tipo: "etp", dados: { objeto: "Papel A4", local: "Breves/PA" } });
    expect(prompt).toContain("[INFO.objeto] Objeto da contratação: Papel A4");
    expect(prompt).toContain("[L14133.art18-p1-VIII]");
    expect(prompt).toContain("etp-XIII");
    expect(system).toMatch(/Nunca invente ids/);
  });
});

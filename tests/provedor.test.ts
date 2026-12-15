import { describe, expect, it } from "vitest";
import { provedorAtivo, resolverModelo } from "@/lib/provedor";

describe("provedor de IA", () => {
  it("usa o gateway por padrão", () => {
    expect(provedorAtivo({})).toBe("gateway");
    expect(resolverModelo(undefined, {}).nome).toBe("anthropic/claude-sonnet-5.5");
  });
  it("usa o Gemini direto quando só há chave do Google", () => {
    const r = resolverModelo("anthropic/claude-opus-4.6", { GOOGLE_GENERATIVE_AI_API_KEY: "x" });
    expect(r.provedor).toBe("google");
    expect(r.nome).toBe("google/gemini-2.5-flash (direto)");
  });
  it("usa o Groq quando só há chave do Groq", () => {
    expect(provedorAtivo({ GROQ_API_KEY: "x" })).toBe("groq");
  });
  it("respeita CONTRATA_PROVEDOR", () => {
    expect(provedorAtivo({ AI_GATEWAY_API_KEY: "a", GROQ_API_KEY: "b", CONTRATA_PROVEDOR: "groq" })).toBe("groq");
  });
});

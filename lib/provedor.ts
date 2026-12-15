import type { LanguageModel } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { modeloPermitido } from "@/lib/config";

// Escolhe de onde vem a IA, nesta ordem:
// 1. AI_GATEWAY_API_KEY (ou OIDC na Vercel com cartão cadastrado): Vercel AI Gateway, modelo escolhido na tela.
// 2. GOOGLE_GENERATIVE_AI_API_KEY: Gemini direto pelo Google AI Studio (tem camada gratuita, sem cartão).
// 3. GROQ_API_KEY: Groq direto (camada gratuita, sem cartão).
// CONTRATA_PROVEDOR força uma opção: "gateway", "google" ou "groq".
export type Provedor = "gateway" | "google" | "groq";

export function provedorAtivo(env: Record<string, string | undefined> = process.env): Provedor {
  const forcado = env.CONTRATA_PROVEDOR as Provedor | undefined;
  if (forcado === "gateway" || forcado === "google" || forcado === "groq") return forcado;
  if (env.AI_GATEWAY_API_KEY) return "gateway";
  if (env.GOOGLE_GENERATIVE_AI_API_KEY) return "google";
  if (env.GROQ_API_KEY) return "groq";
  return "gateway";
}

export function resolverModelo(
  pedido: string | undefined,
  env: Record<string, string | undefined> = process.env,
): { model: LanguageModel; nome: string; provedor: Provedor } {
  const provedor = provedorAtivo(env);
  if (provedor === "google") {
    const id = env.CONTRATA_MODELO_GOOGLE || "gemini-2.5-flash";
    const google = createGoogleGenerativeAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY });
    return { model: google(id), nome: `google/${id} (direto)`, provedor };
  }
  if (provedor === "groq") {
    const id = env.CONTRATA_MODELO_GROQ || "openai/gpt-oss-120b";
    const groq = createGroq({ apiKey: env.GROQ_API_KEY });
    return { model: groq(id), nome: `groq/${id}`, provedor };
  }
  const id = modeloPermitido(pedido);
  return { model: id, nome: id, provedor };
}

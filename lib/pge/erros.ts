import { NextResponse } from "next/server";

export function respostaErro(e: unknown, origem: string) {
  console.error(`[${origem}]`, e);
  const msg = e instanceof Error ? e.message : String(e);
  const semCredencial = /api.key|unauthori|unauthenticated|oidc|authentication|credit card/i.test(msg);
  const limite = /429|rate.?limit|quota|resource.?exhausted|too many/i.test(msg);
  const erro = semCredencial
    ? "A IA não está configurada neste ambiente. Defina GOOGLE_GENERATIVE_AI_API_KEY (Gemini grátis), GROQ_API_KEY ou AI_GATEWAY_API_KEY na Vercel."
    : limite
      ? "O limite gratuito da IA foi atingido. Espere um minuto e tente de novo."
      : "Não foi possível gerar agora. Tente novamente.";
  return NextResponse.json({ erro }, { status: semCredencial ? 503 : limite ? 429 : 500 });
}

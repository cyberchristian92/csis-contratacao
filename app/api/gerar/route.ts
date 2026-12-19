import { NextResponse } from "next/server";
import { EntradaSchema } from "@/lib/entrada";
import { gerarArtefato } from "@/lib/gerar";
import { exigirSessaoApi } from "@/lib/sessao";

export const maxDuration = 120;

export async function POST(req: Request) {
  const authRes = await exigirSessaoApi();
  if (!authRes.ok) return authRes.resposta;
  if (!authRes.usuario.podeEditar) {
    return NextResponse.json(
      { erro: "Seu perfil possui acesso somente leitura e não pode gerar artefatos." },
      { status: 403 },
    );
  }

  const corpo = await req.json().catch(() => null);
  const entrada = EntradaSchema.safeParse(corpo);
  if (!entrada.success) {
    return NextResponse.json({ erro: "Dados inválidos.", detalhes: entrada.error.issues }, { status: 400 });
  }
  try {
    const resultado = await gerarArtefato(entrada.data);
    return NextResponse.json(resultado);
  } catch (e) {
    console.error("[gerar]", e);
    const msg = e instanceof Error ? e.message : String(e);
    const semCredencial = /api.key|unauthori|unauthenticated|oidc|authentication|credit card/i.test(msg);
    const limite = /429|rate.?limit|quota|resource.?exhausted|too many/i.test(msg);
    const erro = semCredencial
      ? "A IA não está configurada neste ambiente. Defina GOOGLE_GENERATIVE_AI_API_KEY (Gemini grátis), GROQ_API_KEY ou AI_GATEWAY_API_KEY na Vercel."
      : limite
        ? "O limite gratuito da IA foi atingido. Espere um minuto e tente de novo."
        : "Não foi possível gerar o documento agora. Tente novamente.";
    return NextResponse.json({ erro }, { status: semCredencial ? 503 : limite ? 429 : 500 });
  }
}

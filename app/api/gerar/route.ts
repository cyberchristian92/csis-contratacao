import { NextResponse } from "next/server";
import { EntradaSchema } from "@/lib/entrada";
import { gerarArtefato } from "@/lib/gerar";

export const maxDuration = 120;

export async function POST(req: Request) {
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
    const semCredencial = /api.key|unauthori|unauthenticated|oidc|authentication/i.test(msg);
    return NextResponse.json(
      {
        erro: semCredencial
          ? "A IA não está configurada neste ambiente. Ative o AI Gateway na Vercel ou defina AI_GATEWAY_API_KEY."
          : "Não foi possível gerar o documento agora. Tente novamente.",
      },
      { status: semCredencial ? 503 : 500 },
    );
  }
}

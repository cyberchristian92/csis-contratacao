import { NextResponse } from "next/server";
import { z } from "zod";
import { CadastroSchema } from "@/lib/pge/cadastro";
import { gerarFicha, PedidoSchema } from "@/lib/pge/ia";
import { respostaErro } from "@/lib/pge/erros";
import { exigirSessaoApi } from "@/lib/sessao";

export const maxDuration = 120;

const Corpo = z.object({ pedido: PedidoSchema, cadastro: CadastroSchema });

// Passo 1: do pedido curto ("20 garrafões de água") para a ficha completa da contratação.
export async function POST(req: Request) {
  const authRes = await exigirSessaoApi();
  if (!authRes.ok) return authRes.resposta;
  if (!authRes.usuario.podeEditar) {
    return NextResponse.json({ erro: "Seu perfil é somente leitura e não pode gerar documentos." }, { status: 403 });
  }

  const corpo = Corpo.safeParse(await req.json().catch(() => null));
  if (!corpo.success) return NextResponse.json({ erro: "Informe o objeto e a quantidade.", detalhes: corpo.error.issues }, { status: 400 });
  try {
    return NextResponse.json(await gerarFicha(corpo.data.pedido, corpo.data.cadastro));
  } catch (e) {
    return respostaErro(e, "ficha");
  }
}

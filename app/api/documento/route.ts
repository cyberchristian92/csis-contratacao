import { NextResponse } from "next/server";
import { z } from "zod";
import { CadastroSchema } from "@/lib/pge/cadastro";
import { FichaSchema, gerarEdicoes } from "@/lib/pge/ia";
import { DocumentoPge } from "@/lib/pge/docx";
import { IDS_MODELOS, modeloPge } from "@/lib/pge/modelos";
import { respostaErro } from "@/lib/pge/erros";
import { exigirSessaoApi } from "@/lib/sessao";

export const maxDuration = 120;

const Corpo = z.object({ modelo: z.enum(IDS_MODELOS), ficha: FichaSchema, cadastro: CadastroSchema });

// Passo 2: preenche o modelo oficial da PGE escolhido e devolve o .docx.
export async function POST(req: Request) {
  const authRes = await exigirSessaoApi();
  if (!authRes.ok) return authRes.resposta;
  if (!authRes.usuario.podeEditar) {
    return NextResponse.json({ erro: "Seu perfil é somente leitura e não pode gerar documentos." }, { status: 403 });
  }

  const corpo = Corpo.safeParse(await req.json().catch(() => null));
  if (!corpo.success) return NextResponse.json({ erro: "Dados inválidos.", detalhes: corpo.error.issues }, { status: 400 });
  const modelo = modeloPge(corpo.data.modelo)!;
  try {
    const doc = await DocumentoPge.abrir(modelo);
    const { edicoes, pendencias } = await gerarEdicoes(modelo, doc.paragrafos(), corpo.data.ficha, corpo.data.cadastro);
    const resumo = doc.aplicar(edicoes);
    const arquivo = await doc.gerar();
    const nome = `${modelo.sigla}-${corpo.data.ficha.objetoResumido}`.normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 80);
    return new NextResponse(new Uint8Array(arquivo), {
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "content-disposition": `attachment; filename="${nome}.docx"`,
        "x-pendencias": encodeURIComponent(JSON.stringify(pendencias.slice(0, 20))),
        "x-resumo": JSON.stringify(resumo).slice(0, 2000),
      },
    });
  } catch (e) {
    return respostaErro(e, "documento");
  }
}

import { NextResponse } from "next/server";
import { ExportarDocxSchema, gerarDocxPge, resolverModeloPge } from "@/lib/docx-pge";
import { exigirSessaoApi } from "@/lib/sessao";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const authRes = await exigirSessaoApi();
  if (!authRes.ok) return authRes.resposta;

  const corpo = await req.json().catch(() => null);
  const parsed = ExportarDocxSchema.safeParse(corpo);
  if (!parsed.success) {
    return NextResponse.json(
      { erro: "Dados inválidos para exportação.", detalhes: parsed.error.issues },
      { status: 400 },
    );
  }

  if (!resolverModeloPge(parsed.data.modelo, parsed.data.submodelo)) {
    return NextResponse.json(
      { erro: `Modelo da PGE não suportado: ${parsed.data.modelo}` },
      { status: 400 },
    );
  }

  try {
    const { buffer, arquivoSugerido } = await gerarDocxPge(parsed.data);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "content-disposition": `attachment; filename="${arquivoSugerido}"`,
        "cache-control": "no-store",
      },
    });
  } catch (e) {
    console.error("[exportar]", e);
    return NextResponse.json({ erro: "Não foi possível gerar o arquivo .docx." }, { status: 500 });
  }
}

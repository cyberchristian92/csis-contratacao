import { NextResponse } from "next/server";
import { DISPOSITIVOS, FONTE_LEI } from "@/lib/corpus";
import { exigirSessaoApi } from "@/lib/sessao";

export const dynamic = "force-dynamic";

export async function GET() {
  const authRes = await exigirSessaoApi();
  if (!authRes.ok) return authRes.resposta;
  return NextResponse.json({ fonte: FONTE_LEI, dispositivos: DISPOSITIVOS });
}

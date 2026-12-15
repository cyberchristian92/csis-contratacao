import { NextResponse } from "next/server";
import { DISPOSITIVOS, FONTE_LEI } from "@/lib/corpus";

export const dynamic = "force-static";

export function GET() {
  return NextResponse.json({ fonte: FONTE_LEI, dispositivos: DISPOSITIVOS });
}

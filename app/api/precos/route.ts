import { NextResponse } from "next/server";
import catmatPapel from "@/data/precos/comprasgov_catmat_papel_a4_461819.json";
import catmatDiesel from "@/data/precos/comprasgov_catmat_diesel_s10_461548.json";
import papelBr from "@/data/precos/comprasgov_pesquisa_preco_papel_a4_461819_br_50.json";
import papelPa from "@/data/precos/comprasgov_pesquisa_preco_papel_pdm19746_pa_50.json";
import dieselPa from "@/data/precos/comprasgov_pesquisa_preco_diesel_s10_461548_pa.json";
import dieselBr from "@/data/precos/comprasgov_pesquisa_preco_diesel_s10_461548_br_50.json";
import { normalizarCotacoes, type CotacaoBruta } from "@/lib/precos";
import { exigirSessaoApi } from "@/lib/sessao";

export const maxDuration = 20;

const BASE_COMPRAS = "https://dadosabertos.compras.gov.br";

type CatmatItem = {
  codigoItem?: number;
  codigoPdm?: number;
  nomePdm?: string;
  descricaoItem?: string;
  nomeClasse?: string;
};

function cacheLocal(codigo: number, uf?: string): { item: CatmatItem | null; registros: CotacaoBruta[]; origem: string } | null {
  if (codigo === 461819) {
    const item = (catmatPapel as { resultado: CatmatItem[] }).resultado[0] ?? null;
    const base = uf === "PA" ? papelPa : papelBr;
    return {
      item,
      registros: (base as { resultado: CotacaoBruta[] }).resultado,
      origem: uf === "PA" ? "Snapshot Compras.gov.br (PDM 19746 · PA)" : "Snapshot Compras.gov.br (CATMAT 461819 · BR)",
    };
  }
  if (codigo === 461548) {
    const item = (catmatDiesel as { resultado: CatmatItem[] }).resultado[0] ?? null;
    const base = uf === "PA" ? dieselPa : dieselBr;
    return {
      item,
      registros: (base as { resultado: CotacaoBruta[] }).resultado,
      origem: uf === "PA" ? "Snapshot Compras.gov.br (CATMAT 461548 · PA)" : "Snapshot Compras.gov.br (CATMAT 461548 · BR)",
    };
  }
  return null;
}

async function fetchJson(url: string) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 7500);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json", "user-agent": "CSIS-ContrataPlus/1.0" },
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

export async function GET(req: Request) {
  const authRes = await exigirSessaoApi();
  if (!authRes.ok) return authRes.resposta;

  const { searchParams } = new URL(req.url);
  const codigoStr = (searchParams.get("codigo") || "461819").replace(/\D/g, "");
  const codigo = Number(codigoStr);
  const uf = (searchParams.get("uf") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2);
  const modo = searchParams.get("modo") || "auto"; // "auto" | "ao_vivo" | "snapshot"

  if (!Number.isInteger(codigo) || codigo <= 0) {
    return NextResponse.json({ erro: "Informe um código CATMAT numérico válido (ex.: 461819 ou 461548)." }, { status: 400 });
  }

  const local = cacheLocal(codigo, uf || undefined);
  if (modo === "snapshot" && local) {
    return NextResponse.json({
      codigo,
      uf: uf || "BR",
      aoVivo: false,
      origem: local.origem,
      item: local.item,
      cotacoes: normalizarCotacoes(local.registros, codigo),
    });
  }

  try {
    const paramsPreco = new URLSearchParams({
      codigoItemCatalogo: String(codigo),
      pagina: "1",
      tamanhoPagina: "50",
    });
    if (uf) paramsPreco.set("estado", uf);

    const [catmatRes, precoRes] = await Promise.allSettled([
      fetchJson(`${BASE_COMPRAS}/modulo-material/4_consultarItemMaterial?codigoItem=${codigo}`),
      fetchJson(`${BASE_COMPRAS}/modulo-pesquisa-preco/1_consultarMaterial?${paramsPreco.toString()}`),
    ]);

    const item =
      catmatRes.status === "fulfilled"
        ? ((catmatRes.value?.resultado?.[0] as CatmatItem | undefined) ?? local?.item ?? null)
        : (local?.item ?? null);

    if (precoRes.status === "fulfilled" && Array.isArray(precoRes.value?.resultado)) {
      const registros = precoRes.value.resultado as CotacaoBruta[];
      return NextResponse.json({
        codigo,
        uf: uf || "BR",
        aoVivo: true,
        origem: `API oficial Compras.gov.br (${uf || "BR"})`,
        item,
        cotacoes: normalizarCotacoes(registros, codigo),
      });
    }

    throw new Error("API do Compras.gov.br indisponível no momento");
  } catch (e) {
    if (local) {
      return NextResponse.json({
        codigo,
        uf: uf || "BR",
        aoVivo: false,
        origem: `${local.origem} (contingência local)`,
        aviso: "Consulta ao vivo no Compras.gov.br indisponível neste momento; exibindo snapshot oficial armazenado.",
        item: local.item,
        cotacoes: normalizarCotacoes(local.registros, codigo),
      });
    }
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      { erro: `Não foi possível consultar o CATMAT ${codigo} no Compras.gov.br (${msg}). Tente 461819 ou 461548.` },
      { status: 502 },
    );
  }
}

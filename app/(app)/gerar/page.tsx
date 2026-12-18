import { Suspense } from "react";
import Gerador from "./gerador";
import { ARTEFATOS_TR_POR_TIPO_CONTRATACAO, LISTA_ARTEFATOS } from "@/lib/artefatos";
import { CAMPOS } from "@/lib/entrada";
import { MODELOS } from "@/lib/config";
import { provedorAtivo, resolverModelo } from "@/lib/provedor";

export const metadata = { title: "Gerar artefato" };

export const dynamic = "force-dynamic";

export default function Pagina() {
  // Fora do AI Gateway só há um modelo (o da chave gratuita configurada).
  const modelos = provedorAtivo() === "gateway" ? [...MODELOS] : [{ id: "direto", nome: resolverModelo(undefined).nome }];
  return (
    <Suspense>
      <Gerador
        artefatos={LISTA_ARTEFATOS}
        trPorTipo={ARTEFATOS_TR_POR_TIPO_CONTRATACAO}
        campos={[...CAMPOS]}
        modelos={modelos}
      />
    </Suspense>
  );
}

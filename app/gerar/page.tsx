import { Suspense } from "react";
import Gerador from "./gerador";
import { LISTA_ARTEFATOS } from "@/lib/artefatos";
import { CAMPOS } from "@/lib/entrada";
import { MODELOS } from "@/lib/config";

export const metadata = { title: "Gerar artefato" };

export default function Pagina() {
  return (
    <Suspense>
      <Gerador
        artefatos={LISTA_ARTEFATOS}
        campos={[...CAMPOS]}
        modelos={[...MODELOS]}
      />
    </Suspense>
  );
}

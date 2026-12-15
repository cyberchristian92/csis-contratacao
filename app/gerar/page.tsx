import { Suspense } from "react";
import Gerador from "./gerador";
import { DISPOSITIVOS } from "@/lib/corpus";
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
        dispositivos={Object.fromEntries(DISPOSITIVOS.map((d) => [d.id, d]))}
      />
    </Suspense>
  );
}

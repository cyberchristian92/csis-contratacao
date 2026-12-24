import { Suspense } from "react";
import Nova from "./nova";
import { MODELOS_PGE } from "@/lib/pge/modelos";

export const metadata = { title: "Nova contratação" };

export default function Pagina() {
  return (
    <Suspense>
      <Nova modelos={MODELOS_PGE} />
    </Suspense>
  );
}

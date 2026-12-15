import Link from "next/link";
import { LISTA_ARTEFATOS } from "@/lib/artefatos";
import { DISPOSITIVOS } from "@/lib/corpus";

const FLUXO: [string, "real" | "demo" | "breve"][] = [
  ["DFD", "real"],
  ["Pesquisa de preços", "demo"],
  ["ETP", "real"],
  ["Mapa de riscos", "real"],
  ["TR", "real"],
  ["Parecer jurídico", "breve"],
  ["Edital", "breve"],
  ["PNCP", "breve"],
  ["Contrato", "demo"],
];

export default function Painel() {
  return (
    <div>
      <header className="mb-4.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[21px] font-bold">Painel de contratações</h1>
          <div className="text-[13px] text-mudo">Planejamento da Lei 14.133/2021 com IA que cita a fonte de cada trecho</div>
        </div>
        <Link href="/gerar" className="rounded-lg bg-rio px-3.5 py-2 font-semibold text-white hover:bg-rio-escuro">+ Nova contratação</Link>
      </header>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {LISTA_ARTEFATOS.map((a) => (
          <Link key={a.tipo} href={`/gerar?tipo=${a.tipo}`} className="rounded-xl border border-linha bg-white p-4 hover:border-rio">
            <div className="text-xs text-mudo">{a.sigla}</div>
            <div className="mt-0.5 text-[17px] font-bold">{a.nome}</div>
            <p className="mt-1.5 text-[13px] text-tinta-2">{a.descricao}</p>
            <span className="mt-2 inline-flex rounded-full bg-rio-claro px-2 py-0.5 text-[11px] font-semibold text-rio-escuro">Gerar com IA →</span>
          </Link>
        ))}
      </div>

      <div className="mt-3.5 rounded-xl border border-linha bg-white p-4">
        <h3 className="mb-2.5 text-sm font-semibold">Fluxo da contratação</h3>
        <div className="flex flex-wrap gap-1.5">
          {FLUXO.map(([etapa, estado]) => (
            <span
              key={etapa}
              className={`rounded-md px-2.5 py-1 text-xs ${estado === "real" ? "bg-rio text-white" : estado === "demo" ? "bg-rio-claro text-rio-escuro" : "bg-linha text-tinta-2"}`}
            >
              {estado === "real" ? "✓ " : ""}{etapa}{estado === "demo" ? " (demo)" : estado === "breve" ? " (em breve)" : ""}
            </span>
          ))}
        </div>
        <p className="mt-2.5 text-xs text-mudo">
          Em azul, o que já funciona com IA. "Demo" abre o <a href="/prototipo" className="text-rio underline">protótipo navegável</a>, com dados fictícios.
        </p>
      </div>

      <div className="mt-3.5 grid gap-3.5 md:grid-cols-3">
        {[
          ["Citação verificável", `A IA só pode citar os ${DISPOSITIVOS.length.toLocaleString("pt-BR")} dispositivos da Lei 14.133 que estão na base, com o texto literal do Planalto. Citação inventada é descartada.`],
          ["Revisão humana registrada", "Cada seção precisa ser marcada como revisada antes de exportar. O documento sai com hash SHA-256, modelo e horário."],
          ["Feito para o Norte", "Considera logística fluvial, sazonalidade e as peculiaridades do local de execução, quando os dados do processo indicam."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-xl border border-[#c3e6f3] bg-gradient-to-b from-[#eef9fd] to-white p-4">
            <h3 className="text-sm font-semibold">{t}</h3>
            <p className="mt-1.5 text-[13px] text-tinta-2">{d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

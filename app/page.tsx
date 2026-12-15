import Link from "next/link";
import { LISTA_ARTEFATOS } from "@/lib/artefatos";
import { PRODUTO } from "@/lib/config";

export default function Inicio() {
  return (
    <div>
      <section className="bg-marinho text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 grid gap-8 md:grid-cols-[1.4fr_1fr] items-center">
          <div>
            <p className="text-sm uppercase tracking-widest text-teal-300">Lei nº 14.133/2021</p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight">{PRODUTO.slogan}</h1>
            <p className="mt-4 text-slate-300 max-w-xl">
              DFD, ETP, Termo de Referência e Mapa de Riscos redigidos com IA. Cada parágrafo mostra o dispositivo da lei
              ou o dado do processo que o sustenta. O que não tem fonte fica destacado para revisão.
            </p>
            <div className="mt-8 flex gap-3">
              <Link href="/gerar" className="rounded-md bg-teal-500 px-5 py-2.5 font-medium text-marinho hover:bg-teal-400">
                Gerar um artefato
              </Link>
              <Link href="/lei" className="rounded-md border border-slate-500 px-5 py-2.5 hover:bg-marinho-2">
                Ver a base legal
              </Link>
            </div>
          </div>
          <img src="/csis-mark.svg" alt="" className="hidden md:block w-56 justify-self-center rounded-2xl bg-white p-4" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-xl font-semibold">Artefatos disponíveis</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LISTA_ARTEFATOS.map((a) => (
            <Link key={a.tipo} href={`/gerar?tipo=${a.tipo}`} className="rounded-lg border border-slate-200 bg-white p-5 hover:border-rio hover:shadow-sm">
              <div className="text-xs font-semibold text-rio">{a.sigla}</div>
              <div className="mt-1 font-medium">{a.nome}</div>
              <p className="mt-2 text-sm text-slate-600">{a.descricao}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 grid gap-6 md:grid-cols-3">
        {[
          ["Citação obrigatória", "O modelo só pode citar dispositivos que estão na base, com o texto literal do Planalto. Citações inventadas são descartadas automaticamente."],
          ["Revisão humana registrada", "Cada seção precisa ser marcada como revisada antes da exportação. O documento sai com o hash SHA-256 e o modelo usado."],
          ["Feito para o Norte", "Considera logística fluvial, sazonalidade e as peculiaridades do local de execução que o art. 23 manda observar."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-lg bg-white border border-slate-200 p-5">
            <div className="font-medium">{t}</div>
            <p className="mt-2 text-sm text-slate-600">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

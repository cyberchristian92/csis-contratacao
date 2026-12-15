"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; rotulo: string; icone: string; demo?: boolean };
const SECOES: { titulo: string; itens: Item[] }[] = [
  { titulo: "Visão geral", itens: [{ href: "/", rotulo: "Painel", icone: "▦" }] },
  {
    titulo: "Planejamento",
    itens: [
      { href: "/gerar", rotulo: "Artefatos com IA", icone: "✎" },
      { href: "/prototipo#precos", rotulo: "Pesquisa de preços", icone: "$", demo: true },
    ],
  },
  { titulo: "Execução", itens: [{ href: "/prototipo#contratos", rotulo: "Contratos", icone: "⧉", demo: true }] },
  {
    titulo: "Segurança",
    itens: [
      { href: "/prototipo#auditoria", rotulo: "Auditoria e versões", icone: "⛨", demo: true },
      { href: "/lei", rotulo: "Base legal", icone: "§" },
    ],
  },
];

export default function Menu() {
  const atual = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {SECOES.map((s) => (
        <div key={s.titulo}>
          <div className="px-3 pt-3.5 pb-1 text-[11px] uppercase tracking-wider text-[#6f819c]">{s.titulo}</div>
          {s.itens.map((i) => {
            const ativo = !i.demo && (i.href === "/" ? atual === "/" : atual.startsWith(i.href));
            const classe = `flex items-center gap-2.5 rounded-lg px-3 py-2 ${ativo ? "bg-rio text-white" : "text-[#cfd8e6] hover:bg-marinho-2"}`;
            const conteudo = (
              <>
                <span className="w-4 text-center">{i.icone}</span>
                <span className="flex-1">{i.rotulo}</span>
                {i.demo && <span className="rounded-full bg-[#22324d] px-1.5 text-[10px] text-[#8fa0b8]">demo</span>}
              </>
            );
            return i.demo ? (
              <a key={i.href} href={i.href} className={classe}>{conteudo}</a>
            ) : (
              <Link key={i.href} href={i.href} className={classe}>{conteudo}</Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

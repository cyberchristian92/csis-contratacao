"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; rotulo: string; icone: string };
const SECOES: { titulo: string; itens: Item[] }[] = [
  {
    titulo: "Visão geral",
    itens: [
      { href: "/painel", rotulo: "Painel", icone: "▦" },
      { href: "/processos", rotulo: "Processos", icone: "▤" },
    ],
  },
  {
    titulo: "Planejamento",
    itens: [
      { href: "/gerar", rotulo: "Artefatos com IA", icone: "✎" },
      { href: "/precos", rotulo: "Pesquisa de preços", icone: "$" },
    ],
  },
  {
    titulo: "Execução",
    itens: [{ href: "/contratos", rotulo: "Contratos", icone: "⧉" }],
  },
  {
    titulo: "Segurança e Lei",
    itens: [
      { href: "/auditoria", rotulo: "Auditoria e versões", icone: "⛨" },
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
            const ativo = atual.startsWith(i.href);
            const classe = `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] transition-colors ${
              ativo ? "bg-rio text-white font-semibold" : "text-[#cfd8e6] hover:bg-marinho-2"
            }`;
            return (
              <Link key={i.href} href={i.href} className={classe}>
                <span className="w-4 text-center">{i.icone}</span>
                <span className="flex-1">{i.rotulo}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

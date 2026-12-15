import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import Menu from "./menu";
import { PRODUTO } from "@/lib/config";

export const metadata: Metadata = {
  title: { default: `${PRODUTO.nome} | Contratações seguras com IA`, template: `%s | ${PRODUTO.nome}` },
  description: PRODUTO.slogan,
  icons: { icon: "/logo-csis.jpg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen md:grid md:grid-cols-[232px_1fr]">
        <aside className="flex flex-col gap-1 bg-marinho px-3 py-4 text-[#cfd8e6] md:sticky md:top-0 md:h-screen">
          <Link href="/" className="flex items-center gap-2.5 px-2.5 pb-4 pt-1 text-[17px] font-bold text-white">
            <img src="/logo-csis.jpg" alt="CSIS" className="h-10 w-10 rounded-lg object-cover" />
            <span>
              {PRODUTO.nome}
              <small className="block text-[11px] font-normal text-[#8fa0b8]">Contratações seguras com IA</small>
            </span>
          </Link>
          <Menu />
          <div className="mt-auto border-t border-[#22324d] px-2.5 pt-3 text-xs">
            <a href="/proposta" className="block text-[#cfd8e6] hover:text-white">Proposta comercial ↗</a>
            <span className="mt-2 block text-[11px] text-[#6f819c]">{PRODUTO.empresa} · {PRODUTO.cidade}</span>
          </div>
        </aside>
        <div className="flex min-w-0 flex-col">
          <main className="flex-1 px-4 py-5 md:px-7">{children}</main>
          <footer className="px-4 pb-4 text-[11px] text-mudo md:px-7">
            A IA auxilia; a responsabilidade pelo documento é do agente público que o revisa e assina.
          </footer>
        </div>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { PRODUTO } from "@/lib/config";

export const metadata: Metadata = {
  title: `${PRODUTO.nome} | Contratações públicas com IA`,
  description: PRODUTO.slogan,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen flex flex-col">
        <header className="bg-marinho text-white">
          <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3">
              <img src="/csis-mark.svg" alt="CSIS" className="h-9 w-9 rounded-md bg-white p-0.5" />
              <span className="font-semibold tracking-tight">{PRODUTO.nome}</span>
            </Link>
            <nav className="ml-auto flex gap-5 text-sm text-slate-200">
              <Link href="/gerar" className="hover:text-white">Gerar artefato</Link>
              <Link href="/lei" className="hover:text-white">Base legal</Link>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white text-xs text-slate-500">
          <div className="mx-auto max-w-6xl px-4 py-4 flex flex-wrap gap-2 justify-between">
            <span>{PRODUTO.empresa} · {PRODUTO.cidade}</span>
            <span>A IA auxilia; a responsabilidade pelo documento é do agente público que o revisa e assina.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

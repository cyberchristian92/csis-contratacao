import type { Metadata } from "next";
import "./globals.css";
import { PRODUTO } from "@/lib/config";

export const metadata: Metadata = {
  title: { default: `${PRODUTO.nome} | Contratações públicas seguras com IA`, template: `%s | ${PRODUTO.nome}` },
  description: PRODUTO.slogan,
  icons: { icon: "/logo-csis.jpg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}

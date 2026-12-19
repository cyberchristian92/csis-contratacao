import Link from "next/link";
import { redirect } from "next/navigation";
import Menu from "./menu";
import SidebarPerfil from "./sidebar-perfil";
import { WorkspaceProvider } from "./workspace-provider";
import { PRODUTO } from "@/lib/config";
import { extrairUsuarioSessao, obterSessaoServidor } from "@/lib/sessao";

export const dynamic = "force-dynamic";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const sessao = await obterSessaoServidor();
  if (!sessao) {
    redirect("/login");
  }
  const usuario = extrairUsuarioSessao(sessao);

  return (
    <WorkspaceProvider usuario={usuario}>
      <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
        <aside className="flex flex-col gap-1 bg-marinho px-3 py-4 text-[#cfd8e6] md:sticky md:top-0 md:h-screen md:overflow-y-auto">
          <Link href="/" className="flex items-center gap-2.5 px-2.5 pb-4 pt-1 text-[17px] font-bold text-white">
            <img src="/logo-csis.jpg" alt="CSIS" className="h-10 w-10 rounded-lg object-cover" />
            <span>
              {PRODUTO.nome}
              <small className="block text-[11px] font-normal text-[#8fa0b8]">Contratações seguras com IA</small>
            </span>
          </Link>
          <Menu ehAdmin={usuario.ehAdmin} />
          <div className="mt-auto space-y-3 border-t border-[#22324d] px-2 pt-3 text-xs">
            <SidebarPerfil usuario={usuario} />
            <div className="flex items-center justify-between text-[11px] text-[#8fa0b8]">
              <Link href="/" className="hover:text-white">
                Página inicial
              </Link>
              <a href="/proposta" className="hover:text-white">
                Proposta técnica
              </a>
            </div>
            <span className="block text-[10.5px] text-[#6f819c]">
              {PRODUTO.empresa} — {PRODUTO.cidade}
            </span>
          </div>
        </aside>
        <div className="flex min-w-0 flex-col">
          <main className="flex-1 px-4 py-5 md:px-7">{children}</main>
          <footer className="no-print px-4 pb-4 text-[11px] text-mudo md:px-7">
            A IA auxilia; a responsabilidade pelo documento é do agente público que o revisa e assina.
          </footer>
        </div>
      </div>
    </WorkspaceProvider>
  );
}

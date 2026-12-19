import { redirect } from "next/navigation";
import PainelUsuarios from "@/components/auth/PainelUsuarios";
import { extrairUsuarioSessao, obterSessaoServidor } from "@/lib/sessao";

export const metadata = { title: "Usuários e acessos" };
export const dynamic = "force-dynamic";

export default async function PaginaUsuarios() {
  const sessao = await obterSessaoServidor();
  if (!sessao) redirect("/login?next=/usuarios");

  const usuario = extrairUsuarioSessao(sessao);
  if (!usuario.ehAdmin) {
    redirect("/painel");
  }

  return <PainelUsuarios usuarioAtualId={usuario.id} />;
}

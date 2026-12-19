import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheckIcon, DocumentCheckIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import { PRODUTO } from "@/lib/config";
import { destinoPosLoginSeguro, obterSessaoServidor } from "@/lib/sessao";
import FormLogin from "@/components/auth/FormLogin";

export const metadata = { title: "Entrar no sistema" };
export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ next?: string }>;
};

export default async function PaginaLogin({ searchParams }: Props) {
  const sessao = await obterSessaoServidor();
  const params = await searchParams;
  const destino = destinoPosLoginSeguro(params?.next);

  if (sessao) {
    redirect(destino);
  }

  return (
    <div className="min-h-screen bg-fundo lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Lado esquerdo institucional */}
      <aside className="flex flex-col justify-between bg-marinho px-8 py-10 text-white sm:px-12 lg:px-16 lg:py-14">
        <div>
          <Link href="/" className="inline-flex items-center gap-3 font-bold tracking-tight text-white">
            <img src="/logo-csis.jpg" alt="CSIS" className="h-10 w-10 rounded-lg object-cover" />
            <span className="text-lg">{PRODUTO.nome}</span>
          </Link>

          <div className="mt-14 max-w-md">
            <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Ambiente restrito a agentes públicos autorizados.
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-[#cbd5e1]">
              Planejamento de contratações sob a Lei nº 14.133/2021 com modelos oficiais da PGE, cotações do
              Compras.gov.br e controle de acesso por perfil.
            </p>

            <ul className="mt-8 space-y-4 text-sm text-[#e2e8f0]">
              <li className="flex items-start gap-3">
                <LockClosedIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#38bdf8]" />
                <span>Autenticação em sessão protegida sem cadastro público aberto.</span>
              </li>
              <li className="flex items-start gap-3">
                <DocumentCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#38bdf8]" />
                <span>Ações e aprovações vinculadas ao usuário autenticado e seu perfil legal.</span>
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#38bdf8]" />
                <span>Trilha de auditoria encadeada em SHA-256 para controle interno e TCE.</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex items-center justify-between border-t border-marinho-2 pt-6 text-xs text-[#94a3b8]">
          <span>
            {PRODUTO.empresa}, {PRODUTO.cidade}
          </span>
          <Link href="/" className="font-semibold text-white hover:underline">
            Voltar ao site
          </Link>
        </div>
      </aside>

      {/* Lado direito componentizado com FormLogin */}
      <main className="flex items-center justify-center bg-white px-6 py-12 sm:px-10">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-marinho">Entrar no sistema</h2>
            <p className="mt-1.5 text-sm text-tinta-2">
              Use o e-mail e a senha liberados pelo administrador do órgão para acessar o painel.
            </p>
          </div>

          <FormLogin destino={destino} />

          <div className="border-t border-linha pt-5 text-xs leading-relaxed text-mudo">
            Precisa de acesso ou redefinição de senha? Solicite diretamente ao administrador responsável pelo{" "}
            {PRODUTO.nome} no seu órgão.
          </div>
        </div>
      </main>
    </div>
  );
}

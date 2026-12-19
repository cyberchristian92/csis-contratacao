import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth, type SessaoAuth } from "@/lib/auth";
import {
  destinoPosLoginSeguro,
  normalizarPerfil,
  permissoesDoUsuario,
  type UsuarioSessao,
} from "@/lib/permissoes";

export { destinoPosLoginSeguro, normalizarPerfil, permissoesDoUsuario, type UsuarioSessao };

export function extrairUsuarioSessao(sessao: SessaoAuth): UsuarioSessao {
  const u = sessao.user as SessaoAuth["user"] & {
    role?: string | null;
    perfil?: string | null;
    orgao?: string | null;
  };
  const role = u.role ?? "user";
  const perfil = normalizarPerfil(u.perfil);
  const perms = permissoesDoUsuario(perfil, role);
  return {
    id: u.id,
    nome: u.name || u.email,
    email: u.email,
    role,
    perfil,
    orgao: u.orgao ?? "",
    ...perms,
  };
}

export async function obterSessaoServidor(): Promise<SessaoAuth | null> {
  try {
    return await auth.api.getSession({ headers: await headers() });
  } catch {
    return null;
  }
}

export async function exigirSessaoApi(): Promise<
  { ok: true; sessao: SessaoAuth; usuario: UsuarioSessao } | { ok: false; resposta: NextResponse }
> {
  const sessao = await obterSessaoServidor();
  if (!sessao) {
    return {
      ok: false,
      resposta: NextResponse.json({ erro: "Autenticação obrigatória. Faça login para continuar." }, { status: 401 }),
    };
  }
  const usuario = extrairUsuarioSessao(sessao);
  return { ok: true, sessao, usuario };
}

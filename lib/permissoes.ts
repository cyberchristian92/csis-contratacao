import { PERFIS, type PerfilAcesso } from "@/lib/trilha";

export type UsuarioSessao = {
  id: string;
  nome: string;
  email: string;
  role: string;
  perfil: PerfilAcesso;
  orgao: string;
  ehAdmin: boolean;
  podeEditar: boolean;
  podeAssinar: boolean;
};

export function normalizarPerfil(valor: unknown): PerfilAcesso {
  const texto = typeof valor === "string" ? valor : "";
  const encontrado = PERFIS.find((p) => p.nome === texto);
  return encontrado ? encontrado.nome : "Planejamento";
}

export function permissoesDoUsuario(perfil: PerfilAcesso, role?: string | null) {
  const ehAdmin = role === "admin";
  if (ehAdmin) {
    return { ehAdmin: true, podeEditar: true, podeAssinar: true };
  }
  const info = PERFIS.find((p) => p.nome === perfil) ?? PERFIS[1];
  return {
    ehAdmin: false,
    podeEditar: info.podeEditar,
    podeAssinar: info.podeAssinar,
  };
}

export function destinoPosLoginSeguro(nextParam: string | null | undefined): string {
  if (!nextParam) return "/painel";
  const limpo = nextParam.trim();
  if (!limpo.startsWith("/") || limpo.startsWith("//") || limpo.startsWith("/login")) {
    return "/painel";
  }
  return limpo;
}

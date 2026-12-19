import { describe, expect, it } from "vitest";
import { destinoPosLoginSeguro, normalizarPerfil, permissoesDoUsuario } from "@/lib/permissoes";

describe("permissões e segurança de login", () => {
  it("concede poderes totais ao administrador independente do perfil", () => {
    const p = permissoesDoUsuario("Auditor (somente leitura)", "admin");
    expect(p).toEqual({ ehAdmin: true, podeEditar: true, podeAssinar: true });
  });

  it("restringe usuário padrão conforme o perfil atribuído", () => {
    const pesquisa = permissoesDoUsuario("Pesquisa de Preços", "user");
    expect(pesquisa).toEqual({ ehAdmin: false, podeEditar: true, podeAssinar: false });

    const auditor = permissoesDoUsuario("Auditor (somente leitura)", "user");
    expect(auditor).toEqual({ ehAdmin: false, podeEditar: false, podeAssinar: false });

    const planejamento = permissoesDoUsuario("Planejamento", "user");
    expect(planejamento).toEqual({ ehAdmin: false, podeEditar: true, podeAssinar: true });
  });

  it("normaliza perfis desconhecidos para Planejamento", () => {
    expect(normalizarPerfil("qualquer_coisa")).toBe("Planejamento");
    expect(normalizarPerfil("Pesquisa de Preços")).toBe("Pesquisa de Preços");
  });

  it("bloqueia open redirect em destinoPosLoginSeguro", () => {
    expect(destinoPosLoginSeguro(undefined)).toBe("/painel");
    expect(destinoPosLoginSeguro("https://evil.com")).toBe("/painel");
    expect(destinoPosLoginSeguro("//evil.com")).toBe("/painel");
    expect(destinoPosLoginSeguro("/login?next=/painel")).toBe("/painel");
    expect(destinoPosLoginSeguro("/gerar?tipo=etp")).toBe("/gerar?tipo=etp");
  });
});

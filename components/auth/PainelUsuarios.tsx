"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { EnvelopeIcon, KeyIcon, ShieldCheckIcon, UserIcon, UserPlusIcon } from "@heroicons/react/24/outline";
import { PERFIS, type PerfilAcesso } from "@/lib/trilha";
import BaseButton from "@/components/ui/BaseButton";
import BaseInput from "@/components/ui/BaseInput";
import { useToast } from "@/components/ui/Toast";

type UsuarioLista = {
  id: string;
  nome: string;
  email: string;
  role: string;
  perfil: PerfilAcesso;
  orgao: string;
  banned: boolean;
  criadoEm: string;
};

export default function PainelUsuarios({ usuarioAtualId }: { usuarioAtualId: string }) {
  const toast = useToast();
  const [usuarios, setUsuarios] = useState<UsuarioLista[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");
  const [perfil, setPerfil] = useState<PerfilAcesso>("Planejamento");
  const [orgao, setOrgao] = useState("");

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await fetch("/api/usuarios", { cache: "no-store" });
      const j = await res.json();
      if (!res.ok) throw new Error(j.erro ?? "Erro ao listar usuários.");
      setUsuarios(j.usuarios ?? []);
    } catch (e) {
      toast.erro(e instanceof Error ? e.message : "Erro ao carregar usuários.");
    } finally {
      setCarregando(false);
    }
  }, [toast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function criarUsuario(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnviando(true);
    try {
      const res = await fetch("/api/usuarios", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ nome, email, senha, role, perfil, orgao }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.erro ?? "Falha ao autorizar usuário.");
      toast.sucesso(`Conta autorizada para ${email.toLowerCase()}.`);
      setNome("");
      setEmail("");
      setSenha("");
      setOrgao("");
      await carregar();
    } catch (e) {
      toast.erro(e instanceof Error ? e.message : "Erro ao criar usuário.");
    } finally {
      setEnviando(false);
    }
  }

  async function atualizar(userId: string, patch: Record<string, unknown>, msgOk: string) {
    try {
      const res = await fetch("/api/usuarios", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId, ...patch }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.erro ?? "Não foi possível atualizar.");
      toast.sucesso(msgOk);
      await carregar();
    } catch (e) {
      toast.erro(e instanceof Error ? e.message : "Erro ao atualizar usuário.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-marinho">Usuários e permissões de acesso</h1>
        <p className="mt-1 text-sm text-tinta-2">
          Somente contas cadastradas aqui podem entrar no sistema. Defina o nível de privilégio e o perfil operacional de cada servidor.
        </p>
      </header>

      <section className="rounded-xl border border-linha bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <UserPlusIcon className="h-5 w-5 text-rio-escuro" />
          <h2 className="text-base font-bold text-marinho">Autorizar novo usuário</h2>
        </div>

        <form onSubmit={criarUsuario} className="grid gap-4 md:grid-cols-2">
          <BaseInput
            label="Nome completo"
            placeholder="Ex.: Maria Silva"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            leftIcon={<UserIcon className="h-4 w-4" />}
            required
          />

          <BaseInput
            label="E-mail autorizado"
            type="email"
            placeholder="servidor@orgao.gov.br"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<EnvelopeIcon className="h-4 w-4" />}
            required
          />

          <BaseInput
            label="Senha inicial (mínimo 8 caracteres)"
            type="password"
            placeholder="Defina uma senha inicial"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            leftIcon={<KeyIcon className="h-4 w-4" />}
            required
          />

          <BaseInput
            label="Órgão ou setor (opcional)"
            placeholder="Ex.: Secretaria de Administração"
            value={orgao}
            onChange={(e) => setOrgao(e.target.value)}
          />

          <label className="block space-y-1.5 text-xs font-semibold text-marinho">
            <span>Perfil na Lei 14.133/2021</span>
            <select
              value={perfil}
              onChange={(e) => setPerfil(e.target.value as PerfilAcesso)}
              className="w-full rounded-lg border border-linha bg-white px-3 py-2.5 text-sm font-normal text-marinho focus:border-rio focus:outline-none"
            >
              {PERFIS.map((p) => (
                <option key={p.nome} value={p.nome}>
                  {p.nome} — {p.descricao}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5 text-xs font-semibold text-marinho">
            <span>Nível de sistema</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "user" | "admin")}
              className="w-full rounded-lg border border-linha bg-white px-3 py-2.5 text-sm font-normal text-marinho focus:border-rio focus:outline-none"
            >
              <option value="user">Usuário operacional (acesso conforme perfil)</option>
              <option value="admin">Administrador (gerencia usuários e acessos)</option>
            </select>
          </label>

          <div className="md:col-span-2 flex justify-end pt-1">
            <BaseButton type="submit" loading={enviando} leftIcon={<UserPlusIcon className="h-4 w-4" />}>
              Cadastrar e liberar acesso
            </BaseButton>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-linha bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-marinho">Contas cadastradas ({usuarios.length})</h2>
          <BaseButton variant="outline" size="sm" onClick={carregar} loading={carregando}>
            Atualizar lista
          </BaseButton>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-linha text-xs text-mudo">
                <th className="py-2.5 pr-3">Usuário</th>
                <th className="py-2.5 pr-3">Perfil operacional</th>
                <th className="py-2.5 pr-3">Privilégio</th>
                <th className="py-2.5 pr-3">Situação</th>
                <th className="py-2.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linha">
              {usuarios.map((u) => {
                const ehProprio = u.id === usuarioAtualId;
                return (
                  <tr key={u.id}>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-marinho">{u.nome}</div>
                      <div className="text-xs text-tinta-2">{u.email}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <select
                        aria-label={`Perfil de ${u.email}`}
                        value={u.perfil}
                        onChange={(e) =>
                          atualizar(u.id, { perfil: e.target.value }, `Perfil de ${u.email} atualizado.`)
                        }
                        className="rounded-md border border-linha bg-fundo px-2 py-1 text-xs font-medium text-marinho"
                      >
                        {PERFIS.map((p) => (
                          <option key={p.nome} value={p.nome}>
                            {p.nome}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 pr-3">
                      <select
                        aria-label={`Privilégio de ${u.email}`}
                        disabled={ehProprio}
                        value={u.role}
                        onChange={(e) =>
                          atualizar(u.id, { role: e.target.value }, `Privilégio de ${u.email} atualizado.`)
                        }
                        className="rounded-md border border-linha bg-fundo px-2 py-1 text-xs font-medium text-marinho disabled:opacity-60"
                      >
                        <option value="user">Padrão</option>
                        <option value="admin">Administrador</option>
                      </select>
                    </td>
                    <td className="py-3 pr-3">
                      {u.banned ? (
                        <span className="inline-flex rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                          Suspenso
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rio-claro px-2 py-0.5 text-xs font-semibold text-rio-escuro">
                          <ShieldCheckIcon className="h-3.5 w-3.5" />
                          Ativo
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      {!ehProprio ? (
                        <BaseButton
                          size="sm"
                          variant={u.banned ? "outline" : "danger"}
                          onClick={() =>
                            atualizar(
                              u.id,
                              { banned: !u.banned },
                              u.banned ? `Acesso de ${u.email} reativado.` : `Acesso de ${u.email} suspenso.`,
                            )
                          }
                        >
                          {u.banned ? "Reativar" : "Suspender"}
                        </BaseButton>
                      ) : (
                        <span className="text-xs text-mudo">Sessão atual</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

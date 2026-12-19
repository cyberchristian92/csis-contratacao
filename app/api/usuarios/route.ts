import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { normalizarPerfil } from "@/lib/permissoes";
import { exigirSessaoApi } from "@/lib/sessao";

const CriarUsuarioSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome completo."),
  email: z.string().trim().email("Informe um e-mail válido."),
  senha: z.string().min(8, "A senha deve ter pelo menos 8 caracteres."),
  role: z.enum(["admin", "user"]).default("user"),
  perfil: z.string().min(2),
  orgao: z.string().trim().max(160).optional(),
});

const AtualizarUsuarioSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["admin", "user"]).optional(),
  perfil: z.string().optional(),
  orgao: z.string().trim().max(160).optional(),
  banned: z.boolean().optional(),
  novaSenha: z.string().min(8).optional(),
});

export async function GET() {
  const authRes = await exigirSessaoApi();
  if (!authRes.ok) return authRes.resposta;
  if (!authRes.usuario.ehAdmin) {
    return NextResponse.json({ erro: "Acesso restrito a administradores." }, { status: 403 });
  }

  const res = await auth.api.listUsers({
    headers: await headers(),
    query: { limit: 100, sortBy: "createdAt", sortDirection: "desc" },
  });

  const usuarios = (res.users ?? []).map((u) => {
    const ext = u as typeof u & { perfil?: string | null; orgao?: string | null };
    return {
      id: u.id,
      nome: u.name,
      email: u.email,
      role: u.role ?? "user",
      perfil: normalizarPerfil(ext.perfil),
      orgao: ext.orgao ?? "",
      banned: Boolean(u.banned),
      criadoEm: u.createdAt,
    };
  });

  return NextResponse.json({ usuarios });
}

export async function POST(req: Request) {
  const authRes = await exigirSessaoApi();
  if (!authRes.ok) return authRes.resposta;
  if (!authRes.usuario.ehAdmin) {
    return NextResponse.json({ erro: "Acesso restrito a administradores." }, { status: 403 });
  }

  const corpo = await req.json().catch(() => null);
  const parsed = CriarUsuarioSchema.safeParse(corpo);
  if (!parsed.success) {
    return NextResponse.json(
      { erro: parsed.error.issues[0]?.message ?? "Dados inválidos para criar usuário." },
      { status: 400 },
    );
  }

  try {
    const perfilNorm = normalizarPerfil(parsed.data.perfil);
    const criado = await auth.api.createUser({
      headers: await headers(),
      body: {
        email: parsed.data.email.toLowerCase(),
        password: parsed.data.senha,
        name: parsed.data.nome,
        role: parsed.data.role,
        data: {
          perfil: perfilNorm,
          orgao: parsed.data.orgao ?? "",
        },
      },
    });
    return NextResponse.json({ usuario: criado.user }, { status: 201 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const duplicado = /exist|duplicate|already/i.test(msg);
    return NextResponse.json(
      { erro: duplicado ? "Já existe um usuário cadastrado com este e-mail." : "Não foi possível criar o usuário." },
      { status: duplicado ? 409 : 400 },
    );
  }
}

export async function PATCH(req: Request) {
  const authRes = await exigirSessaoApi();
  if (!authRes.ok) return authRes.resposta;
  if (!authRes.usuario.ehAdmin) {
    return NextResponse.json({ erro: "Acesso restrito a administradores." }, { status: 403 });
  }

  const corpo = await req.json().catch(() => null);
  const parsed = AtualizarUsuarioSchema.safeParse(corpo);
  if (!parsed.success) {
    return NextResponse.json({ erro: "Parâmetros inválidos para atualização." }, { status: 400 });
  }

  const { userId, role, perfil, orgao, banned, novaSenha } = parsed.data;
  if (userId === authRes.usuario.id && (banned === true || role === "user")) {
    return NextResponse.json(
      { erro: "Você não pode suspender sua própria conta nem remover seu próprio acesso de administrador." },
      { status: 400 },
    );
  }

  const hdrs = await headers();

  try {
    if (role) {
      await auth.api.setRole({ headers: hdrs, body: { userId, role } });
    }
    if (perfil !== undefined || orgao !== undefined) {
      await auth.api.adminUpdateUser({
        headers: hdrs,
        body: {
          userId,
          data: {
            ...(perfil !== undefined ? { perfil: normalizarPerfil(perfil) } : {}),
            ...(orgao !== undefined ? { orgao } : {}),
          },
        },
      });
    }
    if (typeof banned === "boolean") {
      if (banned) {
        await auth.api.banUser({ headers: hdrs, body: { userId, banReason: "Suspenso pelo administrador." } });
      } else {
        await auth.api.unbanUser({ headers: hdrs, body: { userId } });
      }
    }
    if (novaSenha) {
      await auth.api.setUserPassword({ headers: hdrs, body: { userId, newPassword: novaSenha } });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ erro: "Não foi possível atualizar o usuário." }, { status: 400 });
  }
}

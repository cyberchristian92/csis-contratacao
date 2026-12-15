"use client";

import { PERFIS, type PerfilAcesso } from "@/lib/trilha";
import { useWorkspace } from "./workspace-provider";

export default function SidebarPerfil() {
  const { ws, definirPerfil, podeEditar } = useWorkspace();

  if (!ws) {
    return (
      <div className="rounded-lg bg-marinho-2 p-2.5 text-[11px] text-[#8fa0b8]">
        Carregando perfil…
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[#22324d] bg-marinho-2/70 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <b className="text-[12.5px] text-white">{ws.ator}</b>
        <span className="rounded-full bg-rio/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#7fd3f0]">
          {podeEditar ? "RBAC ativo" : "Leitura"}
        </span>
      </div>
      <label className="mt-1.5 block text-[10.5px] text-[#8fa0b8]">
        Perfil (segregação de funções)
        <select
          value={ws.perfil}
          onChange={(e) => definirPerfil(e.target.value as PerfilAcesso)}
          className="mt-1 w-full rounded border border-[#2d4263] bg-marinho px-2 py-1 text-[11.5px] text-white"
        >
          {PERFIS.map((p) => (
            <option key={p.nome} value={p.nome}>
              {p.nome}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

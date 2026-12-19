"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightStartOnRectangleIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";
import { authClient } from "@/lib/auth-client";
import type { UsuarioSessao } from "@/lib/permissoes";
import { useToast } from "@/components/ui/Toast";

export default function SidebarPerfil({ usuario }: { usuario: UsuarioSessao }) {
  const router = useRouter();
  const toast = useToast();
  const [saindo, setSaindo] = useState(false);

  async function sair() {
    setSaindo(true);
    try {
      await authClient.signOut();
      toast.info("Sessão encerrada.");
      router.push("/login");
      router.refresh();
    } catch {
      toast.erro("Não foi possível encerrar a sessão.");
      setSaindo(false);
    }
  }

  return (
    <div className="rounded-lg border border-[#22324d] bg-marinho-2/70 p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <b className="block truncate text-[12.5px] text-white">{usuario.nome}</b>
          <span className="block truncate text-[11px] text-[#94a3b8]">{usuario.email}</span>
        </div>
        {usuario.ehAdmin && (
          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-rio/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#7dd3fc]">
            <ShieldCheckIcon className="h-3 w-3" />
            Admin
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#22324d] pt-2 text-[11px]">
        <span className="truncate text-[#cbd5e1]">{usuario.perfil}</span>
        <button
          type="button"
          onClick={sair}
          disabled={saindo}
          className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-semibold text-[#cbd5e1] hover:bg-marinho hover:text-white disabled:opacity-50"
        >
          <ArrowRightStartOnRectangleIcon className="h-3.5 w-3.5" />
          {saindo ? "Saindo..." : "Sair"}
        </button>
      </div>
    </div>
  );
}

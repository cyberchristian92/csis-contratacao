"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  InformationCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

type TipoToast = "sucesso" | "erro" | "info";

type ItemToast = {
  id: string;
  tipo: TipoToast;
  mensagem: string;
};

type ToastContexto = {
  mostrar: (tipo: TipoToast, mensagem: string, duracaoMs?: number) => void;
  sucesso: (mensagem: string, duracaoMs?: number) => void;
  erro: (mensagem: string, duracaoMs?: number) => void;
  info: (mensagem: string, duracaoMs?: number) => void;
};

const ToastCtx = createContext<ToastContexto | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<ItemToast[]>([]);

  const remover = useCallback((id: string) => {
    setItens((atual) => atual.filter((item) => item.id !== id));
  }, []);

  const mostrar = useCallback(
    (tipo: TipoToast, mensagem: string, duracaoMs = 3500) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItens((atual) => [...atual.slice(-3), { id, tipo, mensagem }]);
      setTimeout(() => remover(id), duracaoMs);
    },
    [remover],
  );

  const valor: ToastContexto = {
    mostrar,
    sucesso: (m, d) => mostrar("sucesso", m, d),
    erro: (m, d) => mostrar("erro", m, d),
    info: (m, d) => mostrar("info", m, d),
  };

  return (
    <ToastCtx.Provider value={valor}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2"
      >
        {itens.map((item) => (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm shadow-lg ${
              item.tipo === "sucesso"
                ? "border-emerald-200 bg-white text-emerald-950"
                : item.tipo === "erro"
                  ? "border-red-200 bg-white text-red-950"
                  : "border-linha bg-white text-marinho"
            }`}
          >
            {item.tipo === "sucesso" && <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />}
            {item.tipo === "erro" && <ExclamationCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />}
            {item.tipo === "info" && <InformationCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-rio" />}
            <span className="flex-1 text-[13.5px] font-medium leading-snug">{item.mensagem}</span>
            <button
              type="button"
              aria-label="Fechar aviso"
              onClick={() => remover(item.id)}
              className="rounded p-0.5 text-mudo hover:text-marinho"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast(): ToastContexto {
  const ctx = useContext(ToastCtx);
  if (!ctx) {
    throw new Error("useToast precisa estar dentro de <ToastProvider>.");
  }
  return ctx;
}

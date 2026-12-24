"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CAMPOS_CADASTRO, type Cadastro as TCadastro } from "@/lib/pge/cadastro";
import { lerCadastro, salvarCadastro } from "@/lib/pge/local";

const GRUPOS = [...new Set(CAMPOS_CADASTRO.map((c) => c.grupo))];

export default function Cadastro() {
  const [dados, setDados] = useState<TCadastro>({});
  const [salvo, setSalvo] = useState(false);

  useEffect(() => setDados(lerCadastro()), []);

  function salvar() {
    salvarCadastro(dados);
    setSalvo(true);
    setTimeout(() => setSalvo(false), 2500);
  }

  return (
    <div className="max-w-3xl">
      <header className="mb-4.5">
        <h1 className="text-[21px] font-bold">Cadastro do órgão</h1>
        <p className="text-[13px] text-mudo">
          Preencha uma vez. Esses dados entram automaticamente em todos os documentos (endereço de entrega, quem assina, dotação, fiscal etc.).
        </p>
      </header>
      <div className="space-y-3.5">
        {GRUPOS.map((g) => (
          <fieldset key={g} className="rounded-xl border border-linha bg-white p-4">
            <legend className="px-1 text-sm font-semibold">{g}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {CAMPOS_CADASTRO.filter((c) => c.grupo === g).map((c) => (
                <label key={c.id} className={`block text-xs font-medium text-tinta-2 ${c.id === "observacoes" || c.id === "endereco" ? "sm:col-span-2" : ""}`}>
                  {c.rotulo}
                  <input
                    value={dados[c.id] ?? ""}
                    placeholder={c.exemplo}
                    onChange={(e) => setDados({ ...dados, [c.id]: e.target.value })}
                    className="mt-1 w-full rounded-md border border-linha px-2 py-1.5 text-sm font-normal"
                  />
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={salvar} className="rounded-md bg-rio px-5 py-2.5 font-semibold text-white hover:bg-rio-escuro">
            Salvar cadastro
          </button>
          {salvo && <span className="text-sm text-green-700">Salvo ✓</span>}
          <Link href="/nova" className="text-sm text-rio underline">Ir para nova contratação →</Link>
        </div>
        <p className="text-xs text-mudo">Por enquanto os dados ficam salvos só neste navegador. Não coloque informações sigilosas.</p>
      </div>
    </div>
  );
}

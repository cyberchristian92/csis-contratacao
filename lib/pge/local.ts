"use client";
// Cadastro do órgão salvo no navegador até existir login/banco.
import type { Cadastro } from "@/lib/pge/cadastro";

export const CHAVE_CADASTRO = "contrata:cadastro-orgao";

export function lerCadastro(): Cadastro {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_CADASTRO) ?? "{}");
  } catch {
    return {};
  }
}

export function salvarCadastro(c: Cadastro) {
  localStorage.setItem(CHAVE_CADASTRO, JSON.stringify(c));
}

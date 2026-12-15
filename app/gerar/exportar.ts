import type { Artefato } from "@/lib/artefatos";
import type { Dispositivo } from "@/lib/corpus";
import type { ResultadoGeracao } from "@/lib/gerar";

function rotuloFonte(id: string, dispositivos: Record<string, Dispositivo>, fatos: ResultadoGeracao["fatos"]) {
  if (id.startsWith("L14133.")) return dispositivos[id]?.rotulo ?? id;
  return `Informado: ${fatos.find((f) => f.id === id)?.rotulo ?? id}`;
}

export function paraMarkdown(art: Artefato, r: ResultadoGeracao, orgao: string, dispositivos: Record<string, Dispositivo>) {
  const linhas: string[] = [`# ${art.nome}`, "", orgao ? `**Órgão:** ${orgao}` : "", ""];
  for (const s of art.secoes) {
    const sec = r.secoes.find((x) => x.id === s.id);
    linhas.push(`## ${s.titulo}`, "");
    for (const p of sec?.paragrafos ?? []) {
      const refs = p.fontes.map((f) => rotuloFonte(f, dispositivos, r.fatos)).join("; ");
      linhas.push(p.texto + (refs ? ` _(Fonte: ${refs})_` : " _(SEM FONTE: revisar)_"), "");
    }
  }
  if (r.pendencias.length) linhas.push("## Pendências", "", ...r.pendencias.map((p) => `- ${p}`), "");
  linhas.push("---", `Gerado com IA (${r.registro.modelo}) em ${new Date(r.registro.geradoEm).toLocaleString("pt-BR")} e revisado pelo agente responsável.`, `SHA-256: ${r.hash}`);
  return linhas.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// HTML simples que o Word abre como documento (.doc).
export function paraWord(art: Artefato, r: ResultadoGeracao, orgao: string, dispositivos: Record<string, Dispositivo>) {
  const corpo = art.secoes
    .map((s) => {
      const sec = r.secoes.find((x) => x.id === s.id);
      const ps = (sec?.paragrafos ?? [])
        .map((p) => {
          const refs = p.fontes.map((f) => rotuloFonte(f, dispositivos, r.fatos)).join("; ");
          return `<p>${esc(p.texto)}${refs ? ` <span style="color:#555;font-size:9pt">(Fonte: ${esc(refs)})</span>` : ""}</p>`;
        })
        .join("");
      return `<h2>${esc(s.titulo)}</h2>${ps}`;
    })
    .join("");
  return `<html><head><meta charset="utf-8"><title>${esc(art.nome)}</title></head><body style="font-family:Arial;font-size:11pt">
<h1>${esc(art.nome)}</h1>${orgao ? `<p><b>Órgão:</b> ${esc(orgao)}</p>` : ""}${corpo}
<hr><p style="font-size:8pt;color:#555">Gerado com IA (${esc(r.registro.modelo)}) em ${new Date(r.registro.geradoEm).toLocaleString("pt-BR")} e revisado pelo agente responsável. SHA-256: ${r.hash}</p></body></html>`;
}

export function baixar(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
}

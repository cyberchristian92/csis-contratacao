// Normalização simples para português: minúsculas, sem acento, sem pontuação.
const STOP = new Set(
  "a o as os de da do das dos e em no na nos nas um uma uns umas por para com sem que se ou ao aos à às pelo pela pelos pelas seu sua seus suas este esta isto esse essa isso ser sao foi como mais quando deste desta lei artigo art inciso caput".split(
    " ",
  ),
);

export function normalizar(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ");
}

// Radical bem simples: corta sufixos comuns para casar "contratação"/"contratações"/"contratar".
function radical(t: string): string {
  return t.replace(/(coes|cao|mente|idades|idade|encia|ancias|ancia|ados|adas|ado|ada|ar|er|ir|os|as|es|s)$/, "");
}

export function tokens(s: string): string[] {
  return normalizar(s)
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP.has(t))
    .map(radical)
    .filter((t) => t.length > 2);
}

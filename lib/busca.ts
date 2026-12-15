import { DISPOSITIVOS, type Dispositivo } from "@/lib/corpus";
import { tokens } from "@/lib/texto";

// BM25 sobre os dispositivos da lei. Pequeno o bastante para rodar em memória.
const K1 = 1.4;
const B = 0.75;

type Doc = { d: Dispositivo; tf: Map<string, number>; len: number };

const docs: Doc[] = DISPOSITIVOS.map((d) => {
  const ts = tokens(`${d.rotulo} ${d.texto}`);
  const tf = new Map<string, number>();
  for (const t of ts) tf.set(t, (tf.get(t) ?? 0) + 1);
  return { d, tf, len: ts.length };
});
const avgLen = docs.reduce((s, x) => s + x.len, 0) / Math.max(docs.length, 1);
const df = new Map<string, number>();
for (const doc of docs) for (const t of doc.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);

function idf(t: string): number {
  const n = df.get(t) ?? 0;
  return Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
}

export function buscar(consulta: string, k = 12): { dispositivo: Dispositivo; score: number }[] {
  const q = [...new Set(tokens(consulta))];
  const res = docs.map((doc) => {
    let s = 0;
    for (const t of q) {
      const f = doc.tf.get(t);
      if (!f) continue;
      s += idf(t) * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * doc.len) / avgLen)));
    }
    return { dispositivo: doc.d, score: s };
  });
  return res
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

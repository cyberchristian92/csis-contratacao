import { generateObject } from "ai";
import { z } from "zod";
import { obterArtefato, type Secao } from "@/lib/artefatos";
import { buscar } from "@/lib/busca";
import { buscarDispositivo, type Dispositivo } from "@/lib/corpus";
import { verificarDocumento } from "@/lib/citacoes";
import { fatosInformados, type Entrada } from "@/lib/entrada";
import { resolverModelo } from "@/lib/provedor";
import { sha256 } from "@/lib/integridade";

const SaidaSchema = z.object({
  secoes: z.array(
    z.object({
      id: z.string().describe("id da seção, exatamente como informado"),
      paragrafos: z.array(
        z.object({
          texto: z.string().describe("parágrafo em português formal, sem marcação"),
          fontes: z.array(z.string()).describe("ids das fontes que sustentam o parágrafo"),
        }),
      ),
    }),
  ),
  pendencias: z.array(z.string()).describe("informações que faltam e que o servidor precisa completar"),
});

function resumirCamposSecao(secao: Secao): string {
  if (!secao.campos?.length) return "";
  const rotulos = Array.from(new Set(secao.campos.map((c) => c.rotulo.trim()).filter(Boolean))).slice(0, 6);
  if (!rotulos.length) return "";
  const sufixo = secao.campos.length > rotulos.length ? ` (+${secao.campos.length - rotulos.length} campos)` : "";
  return ` | campos do modelo: ${rotulos.join("; ")}${sufixo}`;
}

export function montarContexto(entrada: Entrada) {
  const art = obterArtefato(entrada.tipo, entrada.tipoContratacao);
  const fatos = fatosInformados(entrada.dados);
  const consulta = [art.nome, ...art.secoes.map((s) => s.titulo), ...fatos.map((f) => f.valor)].join(" ");
  const ids = new Set<string>([...art.baseLegal, ...art.secoes.flatMap((s) => s.baseLegal)]);
  for (const r of buscar(consulta, 10)) ids.add(r.dispositivo.id);
  const dispositivos = [...ids].map(buscarDispositivo).filter((d): d is Dispositivo => !!d);
  return { art, fatos, dispositivos };
}

export function montarPrompt(entrada: Entrada) {
  const { art, fatos, dispositivos } = montarContexto(entrada);
  const system = [
    "Você é um assistente de planejamento de contratações públicas que redige artefatos da Lei nº 14.133/2021 para órgãos da região Norte do Brasil.",
    "Regras obrigatórias:",
    "1. Cada parágrafo deve listar em `fontes` os ids que o sustentam. Use apenas ids de DISPOSITIVOS (prefixo L14133.) ou de DADOS INFORMADOS (prefixo INFO.). Nunca invente ids nem cite leis, decretos, acórdãos ou súmulas que não estejam na lista.",
    "2. Não invente números, datas, valores, nomes ou fatos. Se um dado necessário não foi informado, escreva o parágrafo indicando [A COMPLETAR: ...] e registre a pendência em `pendencias`.",
    "3. Um parágrafo sem fonte só é aceitável para transições simples; ele será sinalizado para revisão humana.",
    "4. Escreva em português formal e objetivo, como um servidor experiente escreveria. Não repita o texto da lei literalmente; fundamente-se nele.",
    "5. Considere as peculiaridades do local de execução (logística na Amazônia, transporte fluvial, sazonalidade) somente quando os dados informados indicarem.",
    "6. Gere todas as seções pedidas, na ordem, usando exatamente os ids de seção fornecidos. O texto de cada seção entrará como acréscimo fundamentado no modelo oficial da PGE sem suprimir cláusulas fixas.",
  ].join("\n");

  const prompt = [
    `ARTEFATO: ${art.nome} (${art.sigla})${art.modeloPge ? ` [modelo PGE: ${art.modeloPge}]` : ""}`,
    "",
    "SEÇÕES (id | título | orientação | base legal):",
    ...art.secoes.map(
      (s) =>
        `- ${s.id} | ${s.titulo} | ${s.orientacao} | ${s.baseLegal.join(", ") || "sem base específica"}${s.obrigatoria ? " | OBRIGATÓRIA" : ""}${resumirCamposSecao(s)}`,
    ),
    "",
    "DADOS INFORMADOS PELO SERVIDOR:",
    ...(fatos.length ? fatos.map((f) => `[${f.id}] ${f.rotulo}: ${f.valor}`) : ["(nenhum)"]),
    "",
    "DISPOSITIVOS DA LEI 14.133/2021 (texto literal):",
    ...dispositivos.map((d) => `[${d.id}] ${d.rotulo}: ${d.texto}`),
  ].join("\n");

  return { system, prompt, art, fatos, dispositivos };
}

export async function gerarArtefato(entrada: Entrada) {
  const { model, nome: modelo } = resolverModelo(entrada.modelo);
  const { system, prompt, art, fatos } = montarPrompt(entrada);
  const inicio = Date.now();
  const { object, usage } = await generateObject({ model, schema: SaidaSchema, system, prompt, temperature: 0.2 });

  // Garante a ordem e a presença de todas as seções esperadas.
  const porId = new Map(object.secoes.map((s) => [s.id, s]));
  const ordenadas = art.secoes.map((s) => porId.get(s.id) ?? { id: s.id, paragrafos: [] });
  const infos = new Set(fatos.map((f) => f.id));
  const { secoes, relatorio } = verificarDocumento(ordenadas, infos);

  const registro = {
    modelo,
    geradoEm: new Date().toISOString(),
    duracaoMs: Date.now() - inicio,
    tokens: usage?.totalTokens ?? null,
  };
  const hash = await sha256(JSON.stringify({ tipo: entrada.tipo, secoes, registro }));
  const citados: Record<string, Dispositivo> = {};
  for (const id of secoes.flatMap((s) => s.paragrafos.flatMap((p) => p.fontes))) {
    const d = buscarDispositivo(id);
    if (d) citados[id] = d;
  }
  return {
    tipo: entrada.tipo,
    ...(entrada.tipoContratacao ? { tipoContratacao: entrada.tipoContratacao } : {}),
    ...(art.modeloPge ? { modeloPge: art.modeloPge } : {}),
    secoes,
    pendencias: object.pendencias,
    relatorio,
    registro,
    hash,
    fatos,
    citados,
  };
}

export type ResultadoGeracao = Awaited<ReturnType<typeof gerarArtefato>>;

// IA do gerador "só o objeto": 1) monta a ficha da contratação; 2) preenche o modelo da PGE.
import { generateObject } from "ai";
import { z } from "zod";
import { buscarDispositivo, type Dispositivo } from "@/lib/corpus";
import { resolverModelo } from "@/lib/provedor";
import { cadastroComoTexto, type Cadastro } from "@/lib/pge/cadastro";
import { LIMITES_DISPENSA, type ModeloPge } from "@/lib/pge/modelos";
import type { Edicoes, Paragrafo } from "@/lib/pge/docx";

export const PedidoSchema = z.object({
  objeto: z.string().min(3).max(500),
  quantidade: z.string().min(1).max(200),
  valorUnitario: z.string().max(50).optional(),
  observacoes: z.string().max(2000).optional(),
});
export type Pedido = z.infer<typeof PedidoSchema>;

const MODALIDADES = ["pregao_eletronico", "dispensa_valor", "dispensa_outra", "inexigibilidade", "concorrencia"] as const;

export const FichaSchema = z.object({
  objetoResumido: z.string().describe("objeto em uma linha, ex.: Aquisição de água mineral em galões de 20 litros"),
  descricaoDetalhada: z.string().describe("especificação técnica do item, sem marca, com normas aplicáveis"),
  itens: z.array(
    z.object({
      descricao: z.string(),
      unidade: z.string(),
      quantidade: z.number(),
      valorUnitario: z.number().nullable().describe("valor unitário em reais; null se não houver base"),
    }),
  ),
  origemValor: z.enum(["informado", "estimativa_ia", "sem_valor"]),
  justificativaNecessidade: z.string().describe("2 a 4 parágrafos: problema, interesse público, consequência de não contratar"),
  memoriaCalculo: z.string().describe("como a quantidade foi obtida"),
  naturezaComum: z.boolean(),
  modalidade: z.enum(MODALIDADES),
  fundamentacaoModalidade: z.string().describe("por que essa forma de contratação, com artigos da Lei 14.133"),
  criterioJulgamento: z.enum(["menor_preco", "maior_desconto"]),
  exclusivaMeEpp: z.boolean(),
  parcelamento: z.string().describe("justificativa de dividir ou não em lotes/itens"),
  entrega: z.string().describe("forma e prazo de entrega"),
  prazoContrato: z.string(),
  garantiaContratual: z.string().describe("exige ou não garantia (art. 96) e por quê"),
  sustentabilidade: z.string(),
  riscos: z.array(
    z.object({
      risco: z.string(),
      probabilidade: z.enum(["baixa", "media", "alta"]),
      impacto: z.enum(["baixo", "medio", "alto"]),
      dano: z.string(),
      preventiva: z.string(),
      contingencial: z.string(),
      responsavel: z.string(),
    }),
  ),
  pendencias: z.array(z.string()).describe("o que o servidor precisa confirmar ou completar"),
});
export type Ficha = z.infer<typeof FichaSchema>;

const ARTIGOS_BASE = [
  "L14133.art6-XIII",
  "L14133.art6-XLI",
  "L14133.art18-p1-IV",
  "L14133.art23",
  "L14133.art40-p2",
  "L14133.art72",
  "L14133.art74",
  "L14133.art75-II",
  "L14133.art75-p1",
  "L14133.art75-VIII",
  "L14133.art33-I",
  "L14133.art96",
];

function artigos(ids: string[]): string {
  return ids
    .map(buscarDispositivo)
    .filter((d): d is Dispositivo => !!d)
    .map((d) => `[${d.rotulo}] ${d.texto}`)
    .join("\n");
}

export function hojePorExtenso(agora = new Date()): string {
  return agora.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Belem" });
}

const REGRAS_GERAIS = [
  "Você é um servidor experiente de contratações públicas do Estado do Pará, que domina a Lei nº 14.133/2021 e os modelos da PGE-PA.",
  "Escreva em português formal, claro e objetivo.",
  "Nunca invente nomes de pessoas, números de processo, CNPJ, dotação ou dados do órgão: use o CADASTRO DO ÓRGÃO; se faltar, escreva [A COMPLETAR: o que falta].",
  "Não cite decretos, acórdãos ou leis que não estejam nos DISPOSITIVOS fornecidos, exceto a própria Lei 14.133/2021, a LC 123/2006 (tratamento de ME/EPP) e o " + LIMITES_DISPENSA.decreto + " (limites de dispensa).",
].join("\n");

export async function gerarFicha(pedido: Pedido, cadastro: Cadastro) {
  const { model, nome } = resolverModelo(undefined);
  const limite = LIMITES_DISPENSA.comprasServicos.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const system = [
    REGRAS_GERAIS,
    "Sua tarefa: a partir de um pedido curto, montar a ficha completa da contratação que vai alimentar DFD, ETP, Análise de Riscos e Termo de Referência.",
    `Limite de dispensa por valor para compras e serviços comuns em ${LIMITES_DISPENSA.vigencia} (art. 75, II, atualizado pelo ${LIMITES_DISPENSA.decreto}): ${limite}. Para obras e serviços de engenharia (art. 75, I): ${LIMITES_DISPENSA.obrasEngenharia.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.`,
    "Escolha da modalidade: bens e serviços comuns acima do limite → pregão eletrônico (art. 6º, XLI), critério menor preço. Abaixo do limite → dispensa em razão do valor (art. 75, II), lembrando que o limite considera o somatório do que for despendido no exercício com objetos de mesma natureza (art. 75, § 1º) e que é preciso alertar sobre fracionamento. Inexigibilidade só com inviabilidade de competição (art. 74). Explique a escolha.",
    "Se o servidor informou o valor unitário, use-o (origemValor=informado). Se não informou, você pode propor uma estimativa preliminar de mercado (origemValor=estimativa_ia), sempre registrando em pendencias que ela precisa ser confirmada por pesquisa de preços (art. 23: Painel de Preços/Compras.gov, PNCP, cotações). Se não tiver base razoável, use null (origemValor=sem_valor).",
    "Exclusiva para ME/EPP: itens de até R$ 80.000,00 (LC 123/2006, art. 48, I).",
    "Riscos: liste de 3 a 5 riscos realistas para o objeto e para a região (logística na Amazônia, cheias, transporte fluvial, prazo de validade etc. quando fizer sentido).",
  ].join("\n");
  const prompt = [
    `PEDIDO DO SERVIDOR`,
    `- Objeto: ${pedido.objeto}`,
    `- Quantidade: ${pedido.quantidade}`,
    `- Valor unitário informado: ${pedido.valorUnitario?.trim() || "(não informado)"}`,
    `- Observações: ${pedido.observacoes?.trim() || "(nenhuma)"}`,
    "",
    "CADASTRO DO ÓRGÃO",
    cadastroComoTexto(cadastro),
    "",
    "DISPOSITIVOS DA LEI 14.133/2021",
    artigos(ARTIGOS_BASE),
  ].join("\n");
  const { object } = await generateObject({ model, schema: FichaSchema, system, prompt, temperature: 0.2 });
  return { ficha: corrigirFicha(object, pedido), modelo: nome };
}

// Regras que não dependem da IA: confere a modalidade contra o limite de dispensa.
export function corrigirFicha(f: Ficha, pedido?: Pedido): Ficha {
  const ficha = { ...f, pendencias: [...f.pendencias] };
  const total = ficha.itens.reduce((s, i) => s + (i.valorUnitario ?? 0) * i.quantidade, 0);
  if (ficha.modalidade === "dispensa_valor" && total > LIMITES_DISPENSA.comprasServicos) {
    ficha.modalidade = "pregao_eletronico";
    ficha.fundamentacaoModalidade =
      `O valor estimado (${total.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}) supera o limite de dispensa do art. 75, II, da Lei 14.133/21 (${LIMITES_DISPENSA.comprasServicos.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}, ${LIMITES_DISPENSA.decreto}). Tratando-se de bem comum (art. 6º, XIII), a modalidade obrigatória é o pregão, na forma eletrônica (art. 6º, XLI), com critério de menor preço.`;
  }
  if (ficha.origemValor === "estimativa_ia" && !ficha.pendencias.some((p) => /pesquisa de preços/i.test(p))) {
    ficha.pendencias.unshift("Os valores unitários são uma estimativa preliminar da IA: confirmar com pesquisa de preços (art. 23 da Lei 14.133/21) antes de publicar.");
  }
  if (pedido && !pedido.valorUnitario && ficha.origemValor === "informado") ficha.origemValor = "estimativa_ia";
  return ficha;
}

const EdicoesSchema = z.object({
  marcar: z.array(z.string()).describe("ids dos parágrafos [OPÇÃO] que devem ser assinalados (☐ vira ☒)"),
  preencher: z.array(z.object({ id: z.string(), texto: z.string() })).describe("texto final de parágrafos [CAMPO], [VAZIO] ou [OPÇÃO] com X/Y/N"),
  pendencias: z.array(z.string()),
});

const NOMES_MODALIDADE: Record<Ficha["modalidade"], string> = {
  pregao_eletronico: "Pregão eletrônico",
  dispensa_valor: "Dispensa de licitação em razão do valor (art. 75, II)",
  dispensa_outra: "Dispensa de licitação (outra hipótese do art. 75)",
  inexigibilidade: "Inexigibilidade de licitação (art. 74)",
  concorrencia: "Concorrência",
};

export function fichaComoTexto(f: Ficha): string {
  const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const total = f.itens.reduce((s, i) => s + (i.valorUnitario ?? 0) * i.quantidade, 0);
  return [
    `Objeto: ${f.objetoResumido}`,
    `Descrição detalhada: ${f.descricaoDetalhada}`,
    `Itens: ${f.itens.map((i, n) => `${n + 1}) ${i.descricao}, ${i.quantidade} ${i.unidade}, valor unitário ${i.valorUnitario != null ? moeda(i.valorUnitario) : "[A COMPLETAR]"}`).join("; ")}`,
    `Valor total estimado: ${total ? moeda(total) : "[A COMPLETAR: pesquisa de preços]"} (origem: ${f.origemValor})`,
    `Justificativa da necessidade: ${f.justificativaNecessidade}`,
    `Memória de cálculo: ${f.memoriaCalculo}`,
    `Natureza: ${f.naturezaComum ? "bem/serviço comum" : "bem/serviço especial"}`,
    `Forma de contratação: ${NOMES_MODALIDADE[f.modalidade]}. ${f.fundamentacaoModalidade}`,
    `Critério de julgamento: ${f.criterioJulgamento === "menor_preco" ? "menor preço" : "maior desconto"}`,
    `Exclusiva ME/EPP: ${f.exclusivaMeEpp ? "sim" : "não"}`,
    `Parcelamento: ${f.parcelamento}`,
    `Entrega: ${f.entrega}`,
    `Prazo do contrato: ${f.prazoContrato}`,
    `Garantia contratual: ${f.garantiaContratual}`,
    `Sustentabilidade: ${f.sustentabilidade}`,
    `Riscos: ${f.riscos.map((r, n) => `${n + 1}) ${r.risco} (prob. ${r.probabilidade}, impacto ${r.impacto}); dano: ${r.dano}; preventiva: ${r.preventiva}; contingencial: ${r.contingencial}; responsável: ${r.responsavel}`).join(" | ")}`,
  ].join("\n");
}

export function montarPromptPreenchimento(modelo: ModeloPge, paragrafos: Paragrafo[], ficha: Ficha, cadastro: Cadastro) {
  const rotulo: Record<string, string> = { fixo: "FIXO", campo: "CAMPO", vazio: "VAZIO", opcao: "OPÇÃO" };
  const linhas = paragrafos
    .filter((p) => p.tipo !== "tabela-itens")
    .map((p) => `${p.id} [${rotulo[p.tipo]}] ${p.texto.length > 400 && p.tipo === "fixo" ? p.texto.slice(0, 400) + "…" : p.texto}`);
  const system = [
    REGRAS_GERAIS,
    `Sua tarefa: preencher o modelo oficial da PGE-PA "${modelo.nome}" com base na FICHA DA CONTRATAÇÃO e no CADASTRO DO ÓRGÃO.`,
    "O modelo vem como lista de parágrafos com id e tipo:",
    "- [FIXO]: texto do modelo e notas explicativas. NUNCA altere. Use as notas como orientação de como preencher.",
    "- [OPÇÃO]: caixa ☐. Para cada pergunta do modelo, coloque em `marcar` o id da(s) opção(ões) correta(s). Se a opção tiver X, Y, N ou outro trecho a completar, mande também em `preencher` o texto final completo da opção (sem o ☐).",
    "- [CAMPO]: parágrafo com trecho a completar (…, (preencher aqui), (indicar ...), X, xxx, aaaa/nnnn, data, nome, cargo). Mande o texto final em `preencher`, mantendo IGUAL toda a parte fixa e trocando só o trecho a completar. Ex.: 'Justificativa: (Caso se assinale “sim”)' → 'Justificativa: o produto deve ...'. Quando o campo for só '(preencher aqui)', mande apenas o conteúdo.",
    "- [VAZIO]: linha em branco de resposta logo abaixo de uma pergunta/opção. Use para escrever a resposta, justificativa ou detalhamento que o modelo pede ali. Deixe em branco os que não precisam.",
    "Responda TODAS as perguntas do modelo. Seja coerente com a forma de contratação e o critério da ficha. Para cada pergunta de sim/não marque exatamente uma opção.",
    "Datas: use a data de hoje. Assinatura: '(Assinatura)' fica como está; nome e cargo vêm do cadastro.",
    "Número de PAE/memorando: se não houver no cadastro, use [A COMPLETAR: nº do PAE].",
    "A tabela de itens (quantidades e valores) é preenchida automaticamente pelo sistema; não mexa nela.",
    "Em `pendencias`, liste o que o servidor ainda precisa conferir.",
  ].join("\n");
  const prompt = [
    `DATA DE HOJE: ${hojePorExtenso()}`,
    "",
    "CADASTRO DO ÓRGÃO",
    cadastroComoTexto(cadastro),
    "",
    "FICHA DA CONTRATAÇÃO",
    fichaComoTexto(ficha),
    "",
    `MODELO: ${modelo.nome}`,
    ...linhas,
  ].join("\n");
  return { system, prompt };
}

export async function gerarEdicoes(modelo: ModeloPge, paragrafos: Paragrafo[], ficha: Ficha, cadastro: Cadastro) {
  const { model, nome } = resolverModelo(undefined);
  const { system, prompt } = montarPromptPreenchimento(modelo, paragrafos, ficha, cadastro);
  const { object } = await generateObject({ model, schema: EdicoesSchema, system, prompt, temperature: 0.2 });
  const edicoes: Edicoes = {
    marcar: object.marcar,
    preencher: object.preencher,
    itens: ficha.itens.map((i) => ({ descricao: i.descricao, unidade: i.unidade, quantidade: i.quantidade, valorUnitario: i.valorUnitario })),
  };
  return { edicoes, pendencias: object.pendencias, modelo: nome };
}

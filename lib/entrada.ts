import { z } from "zod";

// Dados que o servidor informa. Cada campo preenchido vira uma fonte "INFO.<campo>".
export const CAMPOS = [
  { id: "orgao", rotulo: "Órgão ou entidade", exemplo: "Imprensa Oficial do Estado do Pará (IOEPA)" },
  { id: "objeto", rotulo: "Objeto da contratação", exemplo: "Papel offset 75 g/m², formato A4" },
  { id: "necessidade", rotulo: "Necessidade / problema a resolver", exemplo: "Impressão do Diário Oficial e publicações institucionais" },
  { id: "quantidade", rotulo: "Quantidade e memória de cálculo", exemplo: "22.080 resmas em 12 meses (média de 1.840/mês nos últimos 12 meses)" },
  { id: "valor", rotulo: "Valor estimado e fonte dos preços", exemplo: "R$ 28,40 por resma, mediana de cotações no Compras.gov.br / PNCP" },
  { id: "pca", rotulo: "Item do PCA", exemplo: "PCA 2027, item 37" },
  { id: "prazo", rotulo: "Prazo / data desejada", exemplo: "Entregas mensais a partir de março de 2027" },
  { id: "local", rotulo: "Local de execução e logística", exemplo: "Belém/PA; entrega no almoxarifado central" },
  { id: "contexto", rotulo: "Outras informações", exemplo: "Contrato anterior vence em fevereiro de 2027" },
] as const;

export type CampoId = (typeof CAMPOS)[number]["id"];

export const EntradaSchema = z.object({
  tipo: z.enum(["dfd", "pca", "etp", "riscos", "tr", "edital", "parecer", "fiscalizacao"]),
  tipoContratacao: z
    .enum(["bens_comuns", "servicos_comuns", "locacao_imovel", "engenharia", "dedicacao_exclusiva"])
    .optional(),
  modelo: z.string().max(100).optional(),
  dados: z.record(z.string(), z.string().max(4000)),
});

export type Entrada = z.infer<typeof EntradaSchema>;

export function fatosInformados(dados: Record<string, string>): { id: string; rotulo: string; valor: string }[] {
  return CAMPOS.filter((c) => (dados[c.id] ?? "").trim().length > 0).map((c) => ({
    id: `INFO.${c.id}`,
    rotulo: c.rotulo,
    valor: dados[c.id].trim(),
  }));
}

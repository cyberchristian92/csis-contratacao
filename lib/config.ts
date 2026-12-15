// Nome e identidade do produto num único lugar.
export const PRODUTO = {
  nome: "CSIS Contrata+",
  empresa: "CSIS: CyberNorte Secure Intelligence Services",
  cidade: "Belém/PA",
  slogan: "Planejamento de contratações com IA que cita a fonte de cada trecho",
};

// Modelos disponíveis via Vercel AI Gateway. O primeiro é o padrão.
export const MODELOS = [
  { id: "anthropic/claude-sonnet-5.5", nome: "Claude Sonnet 5.5 (padrão)" },
  { id: "google/gemini-3-flash", nome: "Gemini 3 Flash (rápido e barato)" },
  { id: "anthropic/claude-opus-4.6", nome: "Claude Opus 4.6 (máxima qualidade)" },
] as const;

export function modeloPadrao(): string {
  return process.env.CONTRATA_MODELO || MODELOS[0].id;
}

export function modeloPermitido(id: string | undefined): string {
  if (id && MODELOS.some((m) => m.id === id)) return id;
  return modeloPadrao();
}

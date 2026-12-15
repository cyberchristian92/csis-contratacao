# CSIS Contrata+

Copiloto de IA para o planejamento de contratações públicas (Lei nº 14.133/2021), feito pela
CSIS: CyberNorte Secure Intelligence Services (Belém/PA).

O diferencial é a **citação verificável**: cada parágrafo gerado aponta o dispositivo da lei
(com o texto literal do Planalto) ou o dado do processo que o sustenta. Citações inventadas são
descartadas automaticamente e parágrafos sem fonte ficam destacados para revisão humana.

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha GOOGLE_GENERATIVE_AI_API_KEY (Gemini grátis) ou outra chave
npm run dev
```

Abra http://localhost:3000.

## Testes

```bash
npm test          # vitest
npm run typecheck
```

## Módulos

| Rota | O que faz | Dados |
|---|---|---|
| `/gerar` | DFD, ETP, TR e Mapa de Riscos com citação verificada | IA + base da Lei 14.133 (`data/lei14133.json`) |
| `/precos` | Pesquisa de preços com saneamento estatístico (IN 65/2021) | API pública do Compras.gov.br (`/api/precos`) |
| `/processos`, `/contratos`, `/auditoria` | Acompanhamento e trilha com hash SHA-256 | Salvo no navegador (localStorage) por enquanto |
| `/proposta`, `/prototipo` | Proposta IOEPA e protótipo navegável originais do Bryan | Estático (`public/`) |

## Hospedagem

Vercel (projeto `csis-contratacoes`, região gru1, plano grátis). A IA usa a primeira chave encontrada:
`AI_GATEWAY_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY` ou `GROQ_API_KEY` (veja `lib/provedor.ts`).
Cada push no GitHub publica sozinho.

## Commits

A Vercel só publica commits cujo e-mail de autor está ligado a uma conta do GitHub. No Mac, configure
uma vez: `git config --global user.email "<seu e-mail do GitHub>"`.

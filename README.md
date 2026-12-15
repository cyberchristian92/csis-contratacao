# CSIS Contrata+

Copiloto de IA para o planejamento de contratações públicas (Lei nº 14.133/2021), feito pela
CSIS: CyberNorte Secure Intelligence Services (Belém/PA).

O diferencial é a **citação verificável**: cada parágrafo gerado aponta o dispositivo da lei
(com o texto literal do Planalto) ou o dado do processo que o sustenta. Citações inventadas são
descartadas automaticamente e parágrafos sem fonte ficam destacados para revisão humana.

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha AI_GATEWAY_API_KEY, ou use `vercel env pull`
npm run dev
```

Abra http://localhost:3000.

## Testes

```bash
npm test          # vitest
npm run typecheck
```

## Hospedagem

Vercel (projeto `csis-contrata`, região gru1). A IA passa pelo Vercel AI Gateway, que autentica
por OIDC dentro da Vercel; o modelo padrão fica em `CONTRATA_MODELO`.

## Estrutura

| Caminho | O que é |
|---|---|
| `data/lei14133.json` | Dispositivos da Lei 14.133 com texto literal e link para o Planalto |
| `lib/artefatos.ts` | Estrutura de DFD, ETP, TR e Mapa de Riscos, com a base legal de cada seção |
| `lib/busca.ts` | Busca BM25 na base legal |
| `lib/gerar.ts` | Montagem do prompt e chamada ao modelo |
| `lib/citacoes.ts` | Verificação das citações devolvidas pelo modelo |
| `app/gerar` | Tela de geração, revisão e exportação |

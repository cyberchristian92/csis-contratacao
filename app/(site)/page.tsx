import Link from "next/link";
import { DISPOSITIVOS } from "@/lib/corpus";
import { LISTA_ARTEFATOS } from "@/lib/artefatos";
import { PRODUTO } from "@/lib/config";
import VitrineModulos from "./vitrine-modulos";

// Página inicial estruturada em funil progressivo:
// 1. Topo do funil: ganho de tempo, redução de retrabalho e tranquilidade ao assinar (linguagem de gestor/pregoeiro).
// 2. Meio do funil: como o fluxo funciona na rotina e vitrine prática das 4 frentes do produto.
// 3. Fundo do funil: engenharia jurídica, estatística (art. 23) e cibersegurança verificável (SHA-256, LGPD, ICP-Brasil).

const VALORES = [
  {
    titulo: "Agilidade sem improviso",
    texto: "Saia da página em branco em minutos com minutas completas de DFD, ETP, Riscos, TR e Edital.",
  },
  {
    titulo: "Tranquilidade jurídica",
    texto: "Chega de medo de a IA inventar artigos: cada trecho cita apenas a base oficial ou dados do próprio processo.",
  },
  {
    titulo: "Menos processos devolvidos",
    texto: "Checklists conferem os itens obrigatórios antes de enviar para o jurídico, evitando idas e vindas que travam a compra.",
  },
  {
    titulo: "Parceria próxima no Norte",
    texto: "Desenvolvida em Belém/PA considerando entregas fluviais, cheia/vazante e a realidade de órgãos e prefeituras da Amazônia.",
  },
];

const FLUXO: { n: number; titulo: string; texto: string; href: string; acao: string }[] = [
  {
    n: 1,
    titulo: "Inicie a demanda",
    texto: "Formalize o DFD e alinhe ao PCA em minutos, registrando justificativa, prioridade e quantidade.",
    href: "/gerar?tipo=dfd",
    acao: "Criar DFD →",
  },
  {
    n: 2,
    titulo: "Apure os preços oficiais",
    texto: "Consulte compras públicas reais, limpe preços distorcidos e gere a memória de cálculo pronta para o processo.",
    href: "/precos",
    acao: "Pesquisar preços →",
  },
  {
    n: 3,
    titulo: "Comprove a viabilidade (ETP)",
    texto: "Gere os 13 elementos do Estudo Técnico Preliminar com destaque automático para os pontos obrigatórios.",
    href: "/gerar?tipo=etp",
    acao: "Gerar ETP →",
  },
  {
    n: 4,
    titulo: "Antecipe os riscos",
    texto: "Monte o Mapa de Riscos da licitação e da execução — incluindo prazos e logística regional quando aplicável.",
    href: "/gerar?tipo=riscos",
    acao: "Mapear riscos →",
  },
  {
    n: 5,
    titulo: "Defina o Termo de Referência",
    texto: "Estruture especificações, critérios de medição e valor estimado conectado à pesquisa de preços.",
    href: "/gerar?tipo=tr",
    acao: "Gerar TR →",
  },
  {
    n: 6,
    titulo: "Prepare Edital e Parecer",
    texto: "Gere a minuta de edital e uma nota de conferência prévia para acelerar a análise da assessoria jurídica.",
    href: "/gerar?tipo=parecer",
    acao: "Apoio jurídico →",
  },
  {
    n: 7,
    titulo: "Revise e aprove com histórico",
    texto: "Compare versões lado a lado, garanta revisão humana obrigatória e registre quem aprovou cada etapa.",
    href: "/auditoria",
    acao: "Ver versões →",
  },
  {
    n: 8,
    titulo: "Acompanhe o contrato",
    texto: "Controle prazos de vigência, garantias, saldo e ocorrências no diário do fiscal sem planilhas soltas.",
    href: "/contratos",
    acao: "Abrir contratos →",
  },
  {
    n: 9,
    titulo: "Preste contas sem sustos",
    texto: "Exporte documentos revisados, memória de cálculo e trilha completa pronta para controle interno e TCE.",
    href: "/auditoria",
    acao: "Exportar trilha →",
  },
];

const CAMADA_TECNICA = [
  {
    titulo: "Conferência determinística de citações",
    texto: "O servidor valida cada ID retornado pela IA (L14133.* e INFO.*) contra o texto literal do Planalto e os fatos informados. Citações inexistentes são descartadas antes da renderização.",
    estado: "ativo",
  },
  {
    titulo: "Saneamento estatístico (Compras.gov.br)",
    texto: "Consumo da API de Dados Abertos por CATMAT e UF, isolamento automático de itens divergentes no PDM, filtro Tukey IQR para outliers e escolha orientada por CV (IN SEGES 65/2021).",
    estado: "ativo",
  },
  {
    titulo: "Trilha append-only em Hash Chain (SHA-256)",
    texto: "Todo evento referencia criptograficamente o hash do evento anterior. O verificador integrado recalcula a cadeia de ponta a ponta e detecta qualquer adulteração retroativa.",
    estado: "ativo",
  },
  {
    titulo: "Versionamento imutável com diff",
    texto: "Edições manuais ou por IA geram novas versões (v1, v2...) sem sobrescrever as anteriores, com comparação linha a linha e hash próprio do documento.",
    estado: "ativo",
  },
  {
    titulo: "Segregação de funções (RBAC) e LGPD",
    texto: "Perfis separados por papel no processo (inclusive Auditor somente leitura), hospedagem configurada em São Paulo (gru1) e política de não retenção/treino na versão contratada.",
    estado: "ativo",
  },
  {
    titulo: "Implantação dedicada no órgão",
    texto: "Integração com banco PostgreSQL dedicado, login gov.br / Active Directory com MFA, assinatura ICP-Brasil A3 com carimbo do tempo e envio ao PNCP (art. 174).",
    estado: "implantacao",
  },
];

const FAQ: [string, string][] = [
  [
    "Quanto tempo a equipe realmente economiza no dia a dia?",
    "Em vez de passar dias ou semanas pesquisando artigos da Lei 14.133, juntando cotações em planilhas e montando DFD, ETP, Riscos e TR do zero, o servidor gera uma primeira minuta fundamentada e a memória de cálculo em poucos minutos — concentrando o esforço humano na conferência estratégica e na decisão.",
  ],
  [
    "A IA substitui o servidor ou a assessoria jurídica?",
    "Não. A plataforma prepara o rascunho técnico e aponta exatamente de onde veio cada afirmação, mas exige confirmação de revisão humana seção por seção antes de exportar. A responsabilidade final continua sendo do agente público.",
  ],
  [
    "E se a IA tentar inventar um artigo de lei ou um dado?",
    "Nosso backend confere automaticamente todas as citações contra a base oficial indexada e os dados que você informou. Se o modelo inventar um artigo, a citação é descartada e o trecho fica destacado em amarelo para você revisar ou remover.",
  ],
  [
    "Os dados do órgão são usados para treinar inteligência artificial?",
    "Na implantação contratada, a operação utiliza provedores com cláusula contratual de zero retenção e não treinamento com os dados do órgão. Na demonstração pública aberta, recomendamos testar com dados públicos ou fictícios.",
  ],
  [
    "Como o órgão pode contratar a CSIS Contrata+?",
    "A CSIS é desenvolvedora direta, sem intermediários de revenda. O órgão pode contratar por pregão eletrônico, adesão a ata, dispensa dentro do limite legal ou Contrato Público para Solução Inovadora (LC 182/2021), conforme parecer jurídico local.",
  ],
];

export default function Inicio() {
  const totalDispositivos = DISPOSITIVOS.length.toLocaleString("pt-BR");
  const totalArtefatos = LISTA_ARTEFATOS.length;

  return (
    <div className="bg-white text-marinho">
      {/* Navbar simples e direta */}
      <header className="sticky top-0 z-30 border-b border-[#1d3349] bg-marinho/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
            <img src="/logo-csis.jpg" alt="CSIS" className="h-9 w-9 rounded-lg object-cover" />
            <span>
              {PRODUTO.nome}
              <span className="hidden text-[11px] font-normal text-[#8fa0b8] sm:block">Contratações públicas com IA</span>
            </span>
          </Link>

          <nav className="ml-auto hidden items-center gap-6 text-[13.5px] text-[#cfd8e6] lg:flex">
            <a href="#beneficios" className="hover:text-white">Benefícios</a>
            <a href="#fluxo" className="hover:text-white">Fluxo</a>
            <a href="#solucoes" className="hover:text-white">Soluções</a>
            <a href="#arquitetura" className="hover:text-white">Segurança e Técnica</a>
            <a href="#perguntas" className="hover:text-white">FAQ</a>
          </nav>

          <div className="ml-auto flex items-center gap-2.5 lg:ml-4">
            <a
              href="/proposta"
              className="hidden rounded-lg border border-[#2d4563] px-3 py-2 text-xs font-semibold text-[#cfd8e6] hover:border-rio hover:text-white sm:inline-block"
            >
              Proposta técnica
            </a>
            <Link
              href="/painel"
              className="rounded-lg bg-rio px-4 py-2 text-xs font-semibold text-white hover:bg-rio-escuro sm:text-sm"
            >
              Acessar sistema
            </Link>
          </div>
        </div>
      </header>

      {/* =================================================================== */}
      {/* 1. TOPO DO FUNIL — Dor, Economia de Tempo e Segurança para Assinar  */}
      {/* =================================================================== */}
      <section className="relative overflow-hidden bg-marinho text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{ background: "radial-gradient(950px 440px at 78% -5%, #1d8fb8 0%, transparent 65%)" }}
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 md:grid-cols-[1.15fr_1fr] md:pt-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#2a4766] bg-marinho-2/80 px-3 py-1 text-xs text-[#9fdcf2]">
              <span className="h-2 w-2 rounded-full bg-[#3fb4dc]" />
              Para pregoeiros, equipes de planejamento e gestores públicos
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.12] tracking-tight md:text-[46px]">
              Gere ETP, Termo de Referência e pesquisa de preços <span className="text-[#7fd3f0]">em minutos — com segurança para assinar</span>.
            </h1>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-[#d6e3f0]">
              Reduza o tempo gasto montando documentos do zero e evite devoluções do jurídico ou dos órgãos de controle.
              A IA redige todo o planejamento na Lei 14.133, busca preços oficiais e mostra exatamente a fonte de cada parágrafo.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/gerar?tipo=etp"
                className="rounded-lg bg-rio px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-rio/20 hover:bg-rio-escuro"
              >
                Gerar um ETP em minutos
              </Link>
              <Link
                href="/painel"
                className="rounded-lg border border-[#355275] bg-marinho-2/70 px-5 py-3 text-sm font-semibold text-white hover:border-rio"
              >
                Explorar o sistema completo
              </Link>
            </div>
            <p className="mt-3 text-xs text-[#8fa0b8]">
              Teste gratuito e aberto, sem cadastro · Feita no Pará com foco em segurança jurídica.
            </p>
          </div>

          {/* Card visual focado em GANHO PRÁTICO (linguagem simples de topo de funil) */}
          <div className="rounded-2xl border border-[#2a4766] bg-white p-5 text-marinho shadow-2xl">
            <div className="flex items-center justify-between border-b border-linha pb-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-rio-escuro">Na prática da sua equipe</div>
                <b className="text-[15px]">Do pedido inicial ao TR pronto para licitar</b>
              </div>
              <span className="rounded-full bg-rio-claro px-2.5 py-0.5 text-[11px] font-semibold text-rio-escuro">
                Fluxo guiado
              </span>
            </div>

            <div className="mt-4 space-y-3 text-[13.5px]">
              <div className="rounded-xl border border-linha bg-fundo p-3.5">
                <div className="text-xs font-semibold text-mudo">ANTES (processo manual)</div>
                <p className="mt-1 text-tinta-2">
                  Semanas copiando minutas antigas, buscando preços um a um em sites diferentes e correndo risco de artigo revogado voltar do jurídico.
                </p>
              </div>

              <div className="rounded-xl border border-[#b5e1f1] bg-[#eef9fd] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rio-escuro">AGORA COM {PRODUTO.nome.toUpperCase()}</span>
                  <span className="text-[11px] font-semibold text-rio-escuro">Minutos</span>
                </div>
                <ul className="mt-2 space-y-1.5 text-marinho">
                  <li>✓ Preços pesquisados em compras oficiais com média e mediana prontas</li>
                  <li>✓ Minutas completas com a fonte legal clicável em cada parágrafo</li>
                  <li>✓ Alerta automático antes de exportar se faltar algum item obrigatório</li>
                </ul>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-linha pt-3 text-xs text-mudo">
              <span>Cada aprovação fica registrada com segurança</span>
              <Link href="/precos" className="font-semibold text-rio hover:underline">
                Ver pesquisa de preços →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Faixa de impacto prático no topo do funil */}
      <section className="border-b border-linha bg-fundo">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 text-center sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Minutos", "em vez de semanas para montar DFD, ETP, Riscos e Termo de Referência"],
            ["9 etapas", "do pedido inicial à fiscalização do contrato num único fluxo"],
            ["0", "artigos inventados pela IA chegam ao documento final do órgão"],
            ["100%", "revisão humana obrigatória e registro de quem alterou ou aprovou"],
          ].map(([v, l]) => (
            <div key={l} className="rounded-xl border border-linha bg-white p-4">
              <div className="text-3xl font-bold text-rio-escuro">{v}</div>
              <div className="mt-1 text-[13px] text-tinta-2">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Benefícios & Valores (linguagem de gestor público) */}
      <section id="beneficios" className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.35fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-rio">Por que modernizar agora</p>
            <h2 className="mt-2 text-3xl font-bold leading-snug">
              Sua equipe dedica menos horas a papelada e mais tempo às decisões estratégicas da compra
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-tinta-2">
              Desenvolvido pela <b>CSIS</b> em Belém/PA, o {PRODUTO.nome} une agilidade de inteligência artificial com rigor de
              cibersegurança para tirar o peso operacional das contratações — sem colocar quem assina em risco.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/painel" className="rounded-lg bg-marinho px-4 py-2.5 text-xs font-semibold text-white hover:bg-marinho-2">
                Conhecer o painel →
              </Link>
              <a href="/proposta" className="rounded-lg border border-linha px-4 py-2.5 text-xs font-semibold hover:border-rio">
                Ver proposta para órgãos públicos
              </a>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {VALORES.map((v) => (
              <div key={v.titulo} className="rounded-xl border border-linha bg-fundo/60 p-5">
                <h3 className="font-bold text-marinho">{v.titulo}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-tinta-2">{v.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 2. MEIO DO FUNIL — Fluxo de 9 Etapas + Soluções na Rotina           */}
      {/* =================================================================== */}
      <section id="fluxo" className="border-y border-linha bg-fundo py-16">
        <div className="mx-auto max-w-6xl px-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-rio">Do pedido ao contrato</p>
          <h2 className="mt-2 text-3xl font-bold">Um fluxo integrado para acelerar toda a licitação</h2>
          <p className="mt-2.5 max-w-2xl text-[15px] text-tinta-2">
            Sem planilhas paralelas ou documentos perdidos em pastas. Cada etapa alimenta a seguinte — clique em qualquer passo para testar no sistema.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FLUXO.map((e) => (
              <Link
                key={e.n}
                href={e.href}
                className="group flex flex-col justify-between rounded-xl border border-linha bg-white p-5 transition-colors hover:border-rio"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-marinho text-xs font-bold text-white group-hover:bg-rio">
                      {e.n}
                    </span>
                    <span className="text-xs font-semibold text-rio group-hover:underline">{e.acao}</span>
                  </div>
                  <h3 className="mt-3 font-bold text-marinho group-hover:text-rio-escuro">{e.titulo}</h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-tinta-2">{e.texto}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Vitrine interativa das soluções */}
      <section id="solucoes" className="mx-auto max-w-6xl px-4 py-16">
        <p className="text-xs font-semibold uppercase tracking-widest text-rio">Soluções da plataforma</p>
        <h2 className="mt-2 text-3xl font-bold">Veja como cada módulo economiza tempo com respaldo</h2>
        <p className="mt-2 max-w-2xl text-[15px] text-tinta-2">
          Alterne entre as quatro frentes do sistema e veja como o resultado prático se conecta à garantia técnica.
        </p>
        <VitrineModulos />
      </section>

      {/* Comparativo direto antes de entrar no detalhe técnico */}
      <section className="border-t border-linha bg-fundo/80 py-14">
        <div className="mx-auto max-w-6xl px-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-rio">Por que não usar uma IA comum</p>
          <h2 className="mt-2 max-w-3xl text-3xl font-bold">
            IA genérica inventa resposta para parecer convincente. Compra pública exige prova.
          </h2>
          <div className="mt-7 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-linha bg-white p-6">
              <h3 className="font-semibold text-tinta-2">Chat de IA comum</h3>
              <ul className="mt-3 space-y-2.5 text-[14px] text-tinta-2">
                <li>✗ Pode citar artigo revogado ou inventado da Lei 8.666 / 14.133</li>
                <li>✗ Preenche números ou justificativas sem lastro no processo</li>
                <li>✗ Não pesquisa preços reais nem separa itens divergentes</li>
                <li>✗ Não registra versões nem quem revisou antes de assinar</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-[#c3e6f3] bg-gradient-to-b from-[#eef9fd] to-white p-6">
              <h3 className="font-bold text-marinho">{PRODUTO.nome}</h3>
              <ul className="mt-3 space-y-2.5 text-[14px]">
                <li>✓ Conferência obrigatória de cada citação contra a Lei nº 14.133/2021</li>
                <li>✓ O que falta nos autos vira pendência <code className="rounded bg-white px-1 text-xs">[A COMPLETAR]</code></li>
                <li>✓ Pesquisa oficial no Compras.gov.br com saneamento e memória de cálculo</li>
                <li>✓ Versionamento, comparação de alterações e trilha pronta para auditoria</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. FUNDO DO FUNIL — Engenharia Jurídica, Dados e Cibersegurança     */}
      {/* =================================================================== */}
      <section id="arquitetura" className="bg-marinho py-16 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#7fd3f0]">
                Para TI, Jurídico e Auditoria (detalhes técnicos)
              </p>
              <h2 className="mt-2 max-w-3xl text-3xl font-bold">
                Arquitetura verificável: como garantimos conformidade, integridade e não repúdio
              </h2>
            </div>
            <Link
              href="/auditoria"
              className="rounded-lg border border-[#355275] bg-marinho-2 px-4 py-2 text-xs font-semibold text-[#9fdcf2] hover:border-rio"
            >
              Testar verificador SHA-256 →
            </Link>
          </div>

          <p className="mt-3 max-w-3xl text-[15px] text-[#cfd8e6]">
            Abaixo está o detalhamento técnico do que já roda em produção na plataforma e do que integra às credenciais do órgão na implantação dedicada.
          </p>

          {/* Números técnicos precisos (no fundo do funil) */}
          <div className="mt-7 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [totalDispositivos, "Dispositivos da Lei 14.133/2021 indexados (arts. 1º a 194)"],
              [String(totalArtefatos), "Esquemas estruturados de artefatos com validação Zod"],
              ["BM25 + Regex", "Recuperação normativa e filtro determinístico de citações"],
              ["SHA-256", "Hash chain append-only e integridade de evidências fiscais"],
            ].map(([k, d]) => (
              <div key={k} className="rounded-xl border border-[#22324d] bg-[#0b1724] p-4">
                <div className="font-mono text-lg font-bold text-[#7fd3f0]">{k}</div>
                <div className="mt-1 text-xs text-[#b9c8d8]">{d}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAMADA_TECNICA.map((s) => (
              <div key={s.titulo} className="rounded-xl border border-[#22324d] bg-marinho-2 p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">⛨ {s.titulo}</h3>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                      s.estado === "ativo" ? "bg-rio text-white" : "bg-[#22324d] text-[#9fb3c8]"
                    }`}
                  >
                    {s.estado === "ativo" ? "✓ ativo" : "implantação"}
                  </span>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-[#cfd8e6]">{s.texto}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#22324d] bg-[#0b1724] p-5">
            <div className="text-xs text-[#cfd8e6]">
              <b className="text-white">Fontes e padrões suportados:</b> Planalto (Lei 14.133/2021) · API Compras.gov.br (CATMAT/Preços) · PNCP (art. 174) · Exportação `.doc`, `.md`, JSON e Impressão/PDF · Pronto para `gov.br` e ICP-Brasil.
            </div>
            <Link href="/lei" className="shrink-0 text-xs font-semibold text-[#7fd3f0] hover:underline">
              Consultar base legal completa →
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="perguntas" className="border-t border-linha bg-fundo py-16">
        <div className="mx-auto max-w-3xl px-4">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-rio">Dúvidas frequentes</p>
          <h2 className="mt-2 text-center text-3xl font-bold">Perguntas de gestores, jurídicos e auditores</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map(([p, r]) => (
              <details key={p} className="rounded-xl border border-linha bg-white p-4">
                <summary className="cursor-pointer font-semibold text-marinho">{p}</summary>
                <p className="mt-2 text-[14px] leading-relaxed text-tinta-2">{r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="bg-marinho py-14 text-center text-white">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="text-3xl font-bold">Veja em poucos minutos quanto tempo sua equipe pode economizar</h2>
          <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#cfd8e6]">
            Entre no painel, pesquise um item real no Compras.gov.br ou gere um Estudo Técnico Preliminar com citações conferidas — sem cadastro.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/gerar?tipo=etp" className="rounded-lg bg-rio px-5 py-3 text-sm font-semibold text-white hover:bg-rio-escuro">
              Gerar ETP agora
            </Link>
            <Link href="/painel" className="rounded-lg border border-[#355275] px-5 py-3 text-sm font-semibold hover:bg-marinho-2">
              Acessar o Painel
            </Link>
            <a href="/proposta" className="rounded-lg border border-[#355275] px-5 py-3 text-sm font-semibold hover:bg-marinho-2">
              Proposta Comercial e SLA
            </a>
          </div>
        </div>
      </section>

      {/* Rodapé institucional */}
      <footer className="border-t border-[#1d3349] bg-[#091420] text-[#8fa0b8]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5 font-bold text-white">
              <img src="/logo-csis.jpg" alt="CSIS" className="h-7 w-7 rounded object-cover" />
              {PRODUTO.nome}
            </div>
            <p className="mt-2.5 text-xs leading-relaxed">
              {PRODUTO.empresa} · {PRODUTO.cidade}. Desenvolvedora direta de soluções seguras para contratações públicas sob a Lei nº 14.133/2021.
            </p>
          </div>
          <div className="space-y-2 text-xs">
            <div className="font-semibold text-white">Módulos da plataforma</div>
            <div className="grid grid-cols-2 gap-1.5">
              <Link href="/painel" className="hover:text-white">Painel</Link>
              <Link href="/processos" className="hover:text-white">Processos</Link>
              <Link href="/gerar" className="hover:text-white">Gerador de Artefatos</Link>
              <Link href="/precos" className="hover:text-white">Pesquisa de Preços</Link>
              <Link href="/contratos" className="hover:text-white">Execução Contratual</Link>
              <Link href="/auditoria" className="hover:text-white">Auditoria e Diff</Link>
            </div>
          </div>
          <div className="space-y-2 text-xs">
            <div className="font-semibold text-white">Referências e transparência</div>
            <div className="flex flex-col gap-1.5">
              <Link href="/lei" className="hover:text-white">Base oficial da Lei 14.133/2021</Link>
              <a href="/proposta" className="hover:text-white">Proposta técnica e SLA (IOEPA)</a>
              <a href="/prototipo" className="hover:text-white">Protótipo estático original</a>
            </div>
          </div>
        </div>
        <div className="border-t border-[#162739] py-4 text-center text-[11px] text-[#6f819c]">
          A IA auxilia na redação e conferência normativa; a decisão, revisão e assinatura permanecem sob responsabilidade do agente público.
        </div>
      </footer>
    </div>
  );
}

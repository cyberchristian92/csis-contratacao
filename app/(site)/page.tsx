import Link from "next/link";
import { DISPOSITIVOS } from "@/lib/corpus";
import { LISTA_ARTEFATOS } from "@/lib/artefatos";
import { PRODUTO } from "@/lib/config";
import VitrineModulos from "./vitrine-modulos";

// Página inicial institucional da CSIS Contrata+.
// Todos os números e recursos listados refletem exatamente o que existe na plataforma.

const PILARES = [
  {
    titulo: "Conformidade verificável",
    texto: "A IA consulta dispositivos reais da Lei nº 14.133/2021. Qualquer citação fora da base oficial é descartada antes da exibição.",
  },
  {
    titulo: "Segurança por desenho",
    texto: "Versões imutáveis com SHA-256, trilha encadeada (hash chain), segregação de funções por perfil e zero sobrescrita.",
  },
  {
    titulo: "Transparência da IA",
    texto: "Cada parágrafo exibe a norma ou dado informado que o sustenta. Trechos sem fonte ficam destacados para revisão humana.",
  },
  {
    titulo: "Realidade amazônica",
    texto: "Projetada em Belém/PA para considerar logística fluvial, sazonalidade de cheias e condições locais de entrega e mercado.",
  },
];

const FLUXO: { n: number; titulo: string; texto: string; href: string; badge: string; pronto: boolean }[] = [
  {
    n: 1,
    titulo: "Formalize a demanda (DFD e PCA)",
    texto: "Registre a necessidade, quantidades e alinhamento ao Plano de Contratações Anual (arts. 12, VII e 18).",
    href: "/gerar?tipo=dfd",
    badge: "IA + Base legal",
    pronto: true,
  },
  {
    n: 2,
    titulo: "Pesquise preços oficiais",
    texto: "Consulte o Compras.gov.br (CATMAT), detecte itens divergentes e gere memória de cálculo saneada (art. 23).",
    href: "/precos",
    badge: "API + Saneamento",
    pronto: true,
  },
  {
    n: 3,
    titulo: "Elabore o ETP completo",
    texto: "Estruture os 13 elementos do art. 18, § 1º, com destaque automático aos 5 obrigatórios do § 2º.",
    href: "/gerar?tipo=etp",
    badge: "13 seções",
    pronto: true,
  },
  {
    n: 4,
    titulo: "Mapeie e aloque os riscos",
    texto: "Identifique riscos do planejamento e da execução (incluindo logística regional) nos termos dos arts. 18, X e 22.",
    href: "/gerar?tipo=riscos",
    badge: "Matriz de riscos",
    pronto: true,
  },
  {
    n: 5,
    titulo: "Redija o Termo de Referência",
    texto: "Gere as 10 seções do art. 6º, XXIII e art. 40, § 1º integradas à estimativa de valor da pesquisa de preços.",
    href: "/gerar?tipo=tr",
    badge: "IA + Exportação",
    pronto: true,
  },
  {
    n: 6,
    titulo: "Prepare Edital e apoio Jurídico",
    texto: "Estruture a minuta de edital (art. 25) e gere nota de conferência prévia para a assessoria jurídica (art. 53).",
    href: "/gerar?tipo=parecer",
    badge: "Checklist art. 53",
    pronto: true,
  },
  {
    n: 7,
    titulo: "Controle versões e aprovações",
    texto: "Compare minutas linha a linha (diff), aplique segregação de funções e registre aprovações vinculadas ao SHA-256.",
    href: "/auditoria",
    badge: "Hash chain",
    pronto: true,
  },
  {
    n: 8,
    titulo: "Gerencie a execução contratual",
    texto: "Controle vigências, garantias, saldo e diário do fiscal com hash de evidências, aditivos (art. 124) e rito do art. 158.",
    href: "/contratos",
    badge: "Diário do fiscal",
    pronto: true,
  },
  {
    n: 9,
    titulo: "Preste contas e integre ao órgão",
    texto: "Exporte trilhas completas para controle interno/TCE em JSON/PDF e conecte ICP-Brasil, gov.br e PNCP na implantação dedicada.",
    href: "/auditoria",
    badge: "Integração institucional",
    pronto: false,
  },
];

const SEGURANCA = [
  {
    titulo: "Citação conferida em base oficial",
    texto: "O servidor valida cada dispositivo retornado pela IA contra o JSON literal do Planalto e descarta citações inexistentes.",
    estado: "ativo",
  },
  {
    titulo: "Trilha append-only (hash chain)",
    texto: "Cada evento referencia o SHA-256 do anterior; o verificador integrado detecta imediatamente qualquer alteração retroativa.",
    estado: "ativo",
  },
  {
    titulo: "Versionamento sem sobrescrita",
    texto: "Edições manuais ou por IA criam novas versões (v1, v2...) com diff linha a linha e impressão digital individual.",
    estado: "ativo",
  },
  {
    titulo: "Segregação de funções (RBAC)",
    texto: "Perfis distintos para requisitante, planejamento, pesquisa de preços, jurídico, fiscal e auditor somente leitura.",
    estado: "ativo",
  },
  {
    titulo: "LGPD e processamento no Brasil",
    texto: "Aplicação configurada na região gru1 (São Paulo), orientação de não envio de dados pessoais e sem treino de modelos com dados do órgão.",
    estado: "ativo",
  },
  {
    titulo: "ICP-Brasil, gov.br e banco dedicado",
    texto: "Em implantação contratada: autenticação gov.br/AD com MFA, carimbo do tempo ICP-Brasil, PostgreSQL e assinatura A3 em nuvem.",
    estado: "implantacao",
  },
];

const FAQ: [string, string][] = [
  [
    "A IA substitui o servidor ou a assessoria jurídica?",
    "Não. A plataforma acelera a pesquisa normativa, a apuração de preços e a redação inicial, mas exige marcação de revisão humana seção por seção antes de exportar. A responsabilidade decisória permanece integralmente com o agente público.",
  ],
  [
    "Como a plataforma evita alucinação jurídica?",
    "Todo parágrafo gerado precisa informar os IDs das fontes (dispositivos L14133.* da base oficial ou dados INFO.* do processo). Citações inventadas são descartadas automaticamente pelo backend, e parágrafos sem fonte ficam destacados em amarelo.",
  ],
  [
    "De onde vêm os preços na Pesquisa de Preços?",
    "O módulo consulta a API oficial de Dados Abertos do Compras.gov.br por código CATMAT e UF, detecta itens divergentes no PDM, aplica saneamento estatístico (média, mediana, CV e outliers) e gera memória de cálculo pronta para o ETP e o TR.",
  ],
  [
    "Os dados do órgão treinam modelos de inteligência artificial?",
    "Na versão dedicada ao órgão, os provedores operam com política contratual de não retenção e não treinamento sobre os dados enviados. Na demonstração pública, recomendamos usar apenas dados fictícios ou públicos.",
  ],
  [
    "Como o órgão público pode contratar a solução?",
    "A CSIS é desenvolvedora direta (sem intermediários de revenda). A contratação pode ocorrer por pregão eletrônico, adesão a ata de registro de preços, dispensa dentro do limite legal ou Contrato Público para Solução Inovadora (LC 182/2021), conforme parecer do órgão.",
  ],
];

export default function Inicio() {
  const totalDispositivos = DISPOSITIVOS.length.toLocaleString("pt-BR");
  const totalArtefatos = LISTA_ARTEFATOS.length;

  return (
    <div className="bg-white text-marinho">
      {/* Navbar institucional */}
      <header className="sticky top-0 z-30 border-b border-[#1d3349] bg-marinho/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
            <img src="/logo-csis.jpg" alt="CSIS" className="h-9 w-9 rounded-lg object-cover" />
            <span>
              {PRODUTO.nome}
              <span className="hidden text-[11px] font-normal text-[#8fa0b8] sm:block">CyberNorte Secure Intelligence Services</span>
            </span>
          </Link>

          <nav className="ml-auto hidden items-center gap-6 text-[13.5px] text-[#cfd8e6] lg:flex">
            <a href="#sobre" className="hover:text-white">Sobre</a>
            <a href="#fluxo" className="hover:text-white">Fluxo</a>
            <a href="#modulos" className="hover:text-white">Módulos</a>
            <a href="#seguranca" className="hover:text-white">Segurança</a>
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
              Acessar plataforma
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-marinho text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{ background: "radial-gradient(900px 420px at 78% -5%, #1d8fb8 0%, transparent 65%)" }}
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 md:grid-cols-[1.15fr_1fr] md:pt-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#2a4766] bg-marinho-2/80 px-3 py-1 text-xs text-[#9fdcf2]">
              <span className="h-2 w-2 rounded-full bg-[#3fb4dc]" />
              Lei nº 14.133/2021 · Desenvolvida por especialistas em cibersegurança
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.12] tracking-tight md:text-[46px]">
              Do DFD à execução contratual com <span className="text-[#7fd3f0]">IA que prova cada fonte</span>.
            </h1>
            <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-[#d6e3f0]">
              Elabore DFD, PCA, ETP, Mapa de Riscos, TR, Edital e Pareceres apoiados pelos{" "}
              <b>{totalDispositivos} dispositivos literais</b> da Lei nº 14.133/2021, pesquise preços reais no Compras.gov.br
              e mantenha trilha de auditoria encadeada por SHA-256.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/gerar?tipo=etp"
                className="rounded-lg bg-rio px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-rio/20 hover:bg-rio-escuro"
              >
                Gerar um ETP agora
              </Link>
              <Link
                href="/precos"
                className="rounded-lg border border-[#355275] bg-marinho-2/70 px-5 py-3 text-sm font-semibold text-white hover:border-rio"
              >
                Testar Pesquisa de Preços
              </Link>
            </div>
            <p className="mt-3 text-xs text-[#8fa0b8]">
              Ambiente aberto para demonstração · Sem cadastro · Utilize apenas dados públicos ou fictícios.
            </p>
          </div>

          {/* Card de prova técnica ao vivo */}
          <div className="rounded-2xl border border-[#2a4766] bg-white p-5 text-marinho shadow-2xl">
            <div className="flex items-center justify-between border-b border-linha pb-3 text-xs">
              <div>
                <b className="text-[13px]">ETP 2027/014 · Papel offset 75g</b>
                <div className="text-[11px] text-mudo">Conferência automática antes da exportação</div>
              </div>
              <span className="rounded-full bg-rio-claro px-2.5 py-0.5 text-[11px] font-semibold text-rio-escuro">
                v2 · revisado
              </span>
            </div>

            <div className="mt-3.5 space-y-3 font-serif text-[13.5px] leading-relaxed">
              <div>
                <div className="font-sans text-[10.5px] font-semibold uppercase tracking-wider text-tinta-2">
                  VI. Estimativa do valor (art. 23)
                </div>
                <p className="mt-1">
                  Pesquisa saneada no Compras.gov.br (CATMAT 461819) apontou mediana de R$ 28,40/resma{" "}
                  <span className="whitespace-nowrap rounded bg-[#e8efff] px-1.5 py-0.5 font-sans text-[11px] text-[#1d4ed8]">
                    Informado: valor
                  </span>{" "}
                  <span className="whitespace-nowrap rounded bg-rio-claro px-1.5 py-0.5 font-sans text-[11px] text-rio-escuro">
                    Lei 14.133, art. 23, § 1º, I
                  </span>
                </p>
              </div>

              <div>
                <div className="font-sans text-[10.5px] font-semibold uppercase tracking-wider text-tinta-2">
                  VIII. Justificativa do parcelamento
                </div>
                <p className="mt-1">
                  Recomenda-se adjudicação por item e entregas mensais, por ser técnica e economicamente viável{" "}
                  <span className="whitespace-nowrap rounded bg-rio-claro px-1.5 py-0.5 font-sans text-[11px] text-rio-escuro">
                    Lei 14.133, art. 40, V, b
                  </span>
                </p>
              </div>

              <div className="rounded-lg border-b-2 border-dashed border-alerta-borda bg-alerta px-3 py-2">
                Trecho sem fonte verificada fica sinalizado automaticamente para revisão ou remoção pelo servidor.
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-linha pt-3 text-[11px] text-mudo">
              <span><b className="text-marinho">0</b> citações inventadas aceitas</span>
              <span className="font-mono">SHA-256 7c1e…f04b</span>
            </div>
          </div>
        </div>
      </section>

      {/* Faixa de métricas verificáveis da própria plataforma */}
      <section className="border-b border-linha bg-fundo">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-9 text-center sm:grid-cols-2 lg:grid-cols-4">
          {[
            [totalDispositivos, "dispositivos literais da Lei 14.133/2021 na base oficial"],
            [String(totalArtefatos), "artefatos suportados do DFD à execução contratual"],
            ["100%", "das citações verificadas contra a base antes da exibição"],
            ["SHA-256", "em versões, diário do fiscal e trilha encadeada"],
          ].map(([v, l]) => (
            <div key={l} className="rounded-xl border border-linha bg-white p-4">
              <div className="text-3xl font-bold text-rio-escuro">{v}</div>
              <div className="mt-1 text-[13px] text-tinta-2">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Sobre a CSIS & Pilares */}
      <section id="sobre" className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.35fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-rio">Sobre a plataforma</p>
            <h2 className="mt-2 text-3xl font-bold leading-snug">
              Engenharia direta e cibersegurança aplicadas às compras públicas
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-tinta-2">
              A <b>CSIS (CyberNorte Secure Intelligence Services)</b> desenvolve diretamente o {PRODUTO.nome} em Belém/PA,
              sem intermediação de revenda. Em vez de um chat genérico que inventa artigos de lei, construímos um fluxo
              auditável de ponta a ponta para pregoeiros, equipes de planejamento, jurídicos e fiscais de contrato.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs font-semibold">
              <Link href="/lei" className="rounded-lg border border-linha px-3.5 py-2 hover:border-rio">
                Consultar Base Legal ({totalDispositivos} dispositivos)
              </Link>
              <a href="/proposta" className="rounded-lg border border-linha px-3.5 py-2 hover:border-rio">
                Ler Proposta Técnica
              </a>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {PILARES.map((p) => (
              <div key={p.titulo} className="rounded-xl border border-linha bg-fundo/60 p-5">
                <h3 className="font-bold text-marinho">{p.titulo}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-tinta-2">{p.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Comparativo objetivo */}
      <section className="border-y border-linha bg-fundo/70 py-14">
        <div className="mx-auto max-w-6xl px-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-rio">Por que não usar IA genérica</p>
          <h2 className="mt-2 max-w-3xl text-3xl font-bold">
            Texto bonito sem lastro normativo não se sustenta diante do Controle Interno ou do TCE.
          </h2>
          <div className="mt-7 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-linha bg-white p-6">
              <h3 className="font-semibold text-tinta-2">Chat de IA genérico</h3>
              <ul className="mt-3 space-y-2.5 text-[14px] text-tinta-2">
                <li>✗ Pode citar artigo inexistente, revogado ou de lei antiga</li>
                <li>✗ Mistura dados do processo com estimativas inventadas</li>
                <li>✗ Não saneia pesquisa de preços nem detecta item CATMAT trocado</li>
                <li>✗ Sem trilha de auditoria, versionamento ou segregação de perfis</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-[#c3e6f3] bg-gradient-to-b from-[#eef9fd] to-white p-6">
              <h3 className="font-bold text-marinho">{PRODUTO.nome}</h3>
              <ul className="mt-3 space-y-2.5 text-[14px]">
                <li>✓ Cita apenas dispositivos reais da Lei nº 14.133/2021 e dados informados</li>
                <li>✓ O que não foi informado vira pendência <code className="rounded bg-white px-1 text-xs">[A COMPLETAR]</code></li>
                <li>✓ Consulta real ao Compras.gov.br com saneamento estatístico (art. 23)</li>
                <li>✓ Versionamento com diff, hash SHA-256 encadeado e diário do fiscal</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Fluxo integrado em 9 etapas */}
      <section id="fluxo" className="mx-auto max-w-6xl px-4 py-16">
        <p className="text-xs font-semibold uppercase tracking-widest text-rio">Orquestração ponta a ponta</p>
        <h2 className="mt-2 text-3xl font-bold">Do DFD à prestação de contas, em 9 etapas integradas</h2>
        <p className="mt-2.5 max-w-2xl text-[15px] text-tinta-2">
          Clique em qualquer etapa para abrir o módulo correspondente diretamente na plataforma.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FLUXO.map((e) => (
            <Link
              key={e.n}
              href={e.href}
              className="group rounded-xl border border-linha bg-white p-5 transition-colors hover:border-rio"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-marinho text-xs font-bold text-white group-hover:bg-rio">
                  {e.n}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    e.pronto ? "bg-rio-claro text-rio-escuro" : "bg-linha text-tinta-2"
                  }`}
                >
                  {e.badge}
                </span>
              </div>
              <h3 className="mt-3 font-bold text-marinho group-hover:text-rio-escuro">{e.titulo}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-tinta-2">{e.texto}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Vitrine interativa de módulos */}
      <section id="modulos" className="border-t border-linha bg-fundo py-16">
        <div className="mx-auto max-w-6xl px-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-rio">Módulos da plataforma</p>
          <h2 className="mt-2 text-3xl font-bold">Explore cada módulo funcionando agora</h2>
          <p className="mt-2 max-w-2xl text-[15px] text-tinta-2">
            Planejamento com IA verificável, pesquisa de preços oficial, auditoria criptográfica e fiscalização contratual no mesmo ambiente.
          </p>
          <VitrineModulos />
        </div>
      </section>

      {/* Segurança */}
      <section id="seguranca" className="bg-marinho py-16 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7fd3f0]">Cibersegurança verificável</p>
          <h2 className="mt-2 max-w-3xl text-3xl font-bold">
            Agilidade na contratação pública sem abrir mão de integridade e não repúdio
          </h2>
          <p className="mt-3 max-w-2xl text-[15px] text-[#cfd8e6]">
            Separamos com transparência os controles já executados na plataforma daqueles que dependem de credenciais institucionais do órgão na implantação dedicada.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SEGURANCA.map((s) => (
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
        </div>
      </section>

      {/* Fontes Oficiais & Região Norte */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-rio">Fontes e integração</p>
            <h2 className="mt-2 text-3xl font-bold">Construída para os desafios logísticos da Amazônia</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-tinta-2">
              Planilhas e modelos genéricos ignoram o transporte fluvial, a sazonalidade de cheia e vazante e a restrição de fornecedores locais.
              O {PRODUTO.nome} incorpora essas variáveis nos ETPs, Mapas de Riscos e Termos de Referência sempre que os dados do processo indicarem.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs">
              {["Planalto · Lei 14.133/2021", "Compras.gov.br · CATMAT/Preços", "PNCP (art. 174)", "ICP-Brasil & gov.br"].map((tag) => (
                <span key={tag} className="rounded-full border border-linha bg-fundo px-3 py-1 font-medium text-tinta-2">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {[
              ["Logística fluvial", "Considera fretes por balsa, prazos estendidos e entrega fracionada."],
              ["Sazonalidade", "Reflete janelas de cheia e vazante no cronograma e nos riscos."],
              ["Mercado regional", "Apoia justificativa de parcelamento por lote/item (Súmula 247/TCU)."],
              ["Suporte próximo", `Equipe técnica baseada em ${PRODUTO.cidade} para implantação e treinamento.`],
            ].map(([t, d]) => (
              <div key={t} className="rounded-xl border border-linha bg-fundo p-4">
                <div className="font-bold text-marinho">{t}</div>
                <div className="mt-1 text-[13px] text-tinta-2">{d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="perguntas" className="border-t border-linha bg-fundo py-16">
        <div className="mx-auto max-w-3xl px-4">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-rio">Dúvidas frequentes</p>
          <h2 className="mt-2 text-center text-3xl font-bold">Perguntas sobre conformidade, IA e contratação</h2>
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
          <h2 className="text-3xl font-bold">Teste o fluxo completo agora, sem cadastro</h2>
          <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#cfd8e6]">
            Pesquise preços no Compras.gov.br, gere um ETP com citações conferidas na Lei nº 14.133/2021 e valide a trilha SHA-256 na hora.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/painel" className="rounded-lg bg-rio px-5 py-3 text-sm font-semibold text-white hover:bg-rio-escuro">
              Abrir Painel da Plataforma
            </Link>
            <Link href="/gerar?tipo=etp" className="rounded-lg border border-[#355275] px-5 py-3 text-sm font-semibold hover:bg-marinho-2">
              Gerar ETP com IA
            </Link>
            <a href="/proposta" className="rounded-lg border border-[#355275] px-5 py-3 text-sm font-semibold hover:bg-marinho-2">
              Ver Proposta Comercial
            </a>
          </div>
        </div>
      </section>

      {/* Rodapé institucional em colunas */}
      <footer className="border-t border-[#1d3349] bg-[#091420] text-[#8fa0b8]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5 text-white font-bold">
              <img src="/logo-csis.jpg" alt="CSIS" className="h-7 w-7 rounded object-cover" />
              {PRODUTO.nome}
            </div>
            <p className="mt-2.5 text-xs leading-relaxed">
              {PRODUTO.empresa} · {PRODUTO.cidade}. Desenvolvedora direta de soluções seguras para contratações públicas sob a Lei nº 14.133/2021.
            </p>
          </div>
          <div className="text-xs space-y-2">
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
          <div className="text-xs space-y-2">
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

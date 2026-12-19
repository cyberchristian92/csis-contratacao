import Link from "next/link";
import { DISPOSITIVOS } from "@/lib/corpus";
import { PRODUTO } from "@/lib/config";
import { TIPOS_CONTRATACAO } from "@/lib/tr-escolha";
import VitrineModulos from "./vitrine-modulos";

const BENEFICIOS = [
  {
    titulo: "Minutas em minutos",
    texto: "Saia da página em branco rapidamente com DFD, ETP, Mapa de Riscos e Termo de Referência estruturados.",
  },
  {
    titulo: "Segurança jurídica",
    texto: "Cada trecho cita apenas dispositivos reais da Lei 14.133/2021 ou dados do seu processo.",
  },
  {
    titulo: "Padrão oficial da PGE",
    texto: "Exporte em Word (.docx) mantendo cabeçalhos, numeração e todas as cláusulas obrigatórias.",
  },
  {
    titulo: "Preços oficiais integrados",
    texto: "Pesquise cotações no Compras.gov.br e envie a estimativa pronta direto para o processo.",
  },
] as const;

const PASSOS = [
  { n: 1, titulo: "Inicie a demanda", texto: "Formalize o DFD com necessidade, quantidades e alinhamento ao PCA." },
  { n: 2, titulo: "Pesquise preços", texto: "Consulte valores homologados e gere a memória de cálculo saneada." },
  { n: 3, titulo: "Elabore o ETP", texto: "Estruture os 13 elementos do art. 18 com destaque para os itens obrigatórios." },
  { n: 4, titulo: "Mapeie os riscos", texto: "Identifique eventos, impacto, ações preventivas e plano de contingência." },
  { n: 5, titulo: "Gere o Termo de Referência", texto: "O sistema seleciona o modelo PGE certo pelo objeto e preenche as especificações." },
  { n: 6, titulo: "Acompanhe e preste contas", texto: "Edital, fiscalização de contratos e trilha de auditoria no mesmo ambiente." },
] as const;

const MODELOS_PRINCIPAIS = [
  { rotulo: "DFD", nome: "Documento de Formalização da Demanda", href: "/gerar?tipo=dfd" },
  { rotulo: "ETP", nome: "Estudo Técnico Preliminar", href: "/gerar?tipo=etp" },
  { rotulo: "Riscos", nome: "Mapa e Análise de Riscos", href: "/gerar?tipo=riscos" },
  { rotulo: "TR", nome: "Termo de Referência (5 modelos PGE)", href: "/gerar?tipo=tr" },
] as const;

const PERGUNTAS: [string, string][] = [
  [
    "Os documentos exportados seguem os modelos oficiais da PGE?",
    "Sim. A exportação em Word (.docx) parte dos arquivos originais da PGE, preserva todas as cláusulas fixas e insere apenas os preenchimentos e acréscimos do seu processo.",
  ],
  [
    "Como escolher entre os cinco modelos de Termo de Referência?",
    "Ao digitar o objeto da contratação, o sistema identifica automaticamente se é aquisição de bens, serviço comum, locação de imóvel, engenharia/obras ou dedicação exclusiva de mão de obra — e você confirma com um clique.",
  ],
  [
    "A IA pode inventar artigos de lei ou informações?",
    "Não. O servidor valida todas as citações contra a base oficial da Lei 14.133/2021 e os fatos informados no processo, sinalizando qualquer trecho que precise de revisão humana.",
  ],
  [
    "Como o órgão pode contratar a plataforma?",
    "A CSIS atua como desenvolvedora direta, viabilizando contratação por pregão eletrônico, adesão a ata, dispensa no limite legal ou CPSI (LC 182/2021).",
  ],
];

export default function Inicio() {
  const totalDispositivos = DISPOSITIVOS.length.toLocaleString("pt-BR");

  return (
    <div className="min-h-screen bg-fundo text-marinho">
      <header className="sticky top-0 z-30 border-b border-linha bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight text-marinho">
            <img src="/logo-csis.jpg" alt="CSIS" className="h-8 w-8 rounded-md object-cover" />
            <span className="text-[15.5px]">{PRODUTO.nome}</span>
          </Link>

          <nav className="hidden items-center gap-7 text-[13.5px] font-medium text-tinta-2 md:flex">
            <a href="#como-funciona" className="hover:text-marinho">
              Como funciona
            </a>
            <a href="#solucoes" className="hover:text-marinho">
              Soluções
            </a>
            <a href="#modelos" className="hover:text-marinho">
              Modelos PGE
            </a>
            <a href="#duvidas" className="hover:text-marinho">
              Dúvidas
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-[13.5px] font-semibold text-tinta-2 hover:text-marinho"
            >
              Entrar
            </Link>
            <Link
              href="/painel"
              className="rounded-md bg-marinho px-4 py-2 text-[13.5px] font-semibold text-white transition-colors hover:bg-marinho-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rio"
            >
              Acessar sistema
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Abertura direta e objetiva */}
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 md:pb-20 md:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_0.9fr]">
            <div>
              <h1 className="max-w-[18ch] text-4xl font-bold leading-[1.1] tracking-tight text-marinho sm:text-[48px]">
                Gere documentos de licitação em minutos com segurança jurídica.
              </h1>
              <p className="mt-5 max-w-[56ch] text-[16.5px] leading-relaxed text-tinta-2">
                Elabore DFD, ETP, Mapa de Riscos e Termos de Referência nos modelos oficiais da PGE, com pesquisa de
                preços no Compras.gov.br e respaldo na Lei 14.133/2021 — reduzindo erros e devoluções dos órgãos de
                controle.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/gerar"
                  className="rounded-md bg-rio px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-rio-escuro focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rio"
                >
                  Criar documento agora
                </Link>
                <Link
                  href="/painel"
                  className="rounded-md border border-linha bg-white px-5 py-3 text-sm font-semibold text-marinho transition-colors hover:border-marinho focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rio"
                >
                  Explorar o sistema
                </Link>
              </div>
              <p className="mt-3.5 text-xs text-mudo">
                Acesso exclusivo para servidores e equipes autorizadas pelo órgão.
              </p>
            </div>

            {/* Acesso imediato aos 4 modelos principais sem poluição */}
            <aside aria-label="Acesso rápido aos modelos" className="rounded-lg border border-linha bg-white p-6 shadow-sm">
              <h2 className="text-sm font-bold text-marinho">O que você precisa gerar hoje?</h2>
              <p className="mt-1 text-xs text-tinta-2">Escolha um documento para preencher e baixar em Word (.docx).</p>

              <div className="mt-4 divide-y divide-linha border-y border-linha">
                {MODELOS_PRINCIPAIS.map((m) => (
                  <Link
                    key={m.rotulo}
                    href={m.href}
                    className="flex items-center justify-between gap-4 py-3 text-sm transition-colors hover:text-rio-escuro"
                  >
                    <span>
                      <strong className="font-semibold text-marinho">{m.rotulo}</strong>
                      <span className="ml-2 text-tinta-2">{m.nome}</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-rio-escuro">Abrir</span>
                  </Link>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="text-mudo">Precisa de referência de preços?</span>
                <Link href="/precos" className="font-semibold text-rio-escuro hover:underline">
                  Consultar Compras.gov.br
                </Link>
              </div>
            </aside>
          </div>
        </section>

        {/* 4 pilares diretos de valor */}
        <section className="border-y border-linha bg-white">
          <div className="mx-auto grid max-w-6xl divide-y divide-linha px-4 sm:grid-cols-2 sm:divide-x sm:divide-y-0 sm:px-6 lg:grid-cols-4">
            {BENEFICIOS.map((b) => (
              <div key={b.titulo} className="py-6 sm:px-6 first:sm:pl-0 last:sm:pr-0">
                <h2 className="text-[15px] font-bold text-marinho">{b.titulo}</h2>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-tinta-2">{b.texto}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Fluxo simples em 6 passos */}
        <section id="como-funciona" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-[60ch]">
            <h2 className="text-2xl font-bold tracking-tight text-marinho sm:text-3xl">
              Do pedido inicial ao contrato em um fluxo único
            </h2>
            <p className="mt-2.5 text-[15px] text-tinta-2">
              Cada etapa reaproveita os dados informados antes para evitar retrabalho entre as equipes.
            </p>
          </div>

          <ol className="mt-8 grid gap-x-10 gap-y-6 border-t border-linha pt-8 md:grid-cols-2 lg:grid-cols-3">
            {PASSOS.map((p) => (
              <li key={p.n} className="flex gap-3.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-linha bg-white text-xs font-bold text-marinho tabular-nums">
                  {p.n}
                </span>
                <div>
                  <h3 className="text-[15px] font-bold text-marinho">{p.titulo}</h3>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-tinta-2">{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Vitrine interativa das 4 soluções */}
        <section id="solucoes" className="border-t border-linha bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-[60ch]">
              <h2 className="text-2xl font-bold tracking-tight text-marinho sm:text-3xl">Soluções da plataforma</h2>
              <p className="mt-2 text-[15px] text-tinta-2">
                Alterne entre os módulos para ver como a equipe ganha velocidade sem perder controle.
              </p>
            </div>
            <VitrineModulos />
          </div>
        </section>

        {/* Os 5 modelos de Termo de Referência e demais documentos PGE */}
        <section id="modelos" className="border-t border-linha bg-fundo py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-[60ch]">
                <h2 className="text-2xl font-bold tracking-tight text-marinho sm:text-3xl">
                  Modelos oficiais da PGE prontos para uso
                </h2>
                <p className="mt-2 text-[15px] text-tinta-2">
                  Além de DFD, ETP e Análise de Riscos, o sistema escolhe automaticamente o modelo certo de Termo de
                  Referência pelo objeto informado.
                </p>
              </div>
              <Link href="/gerar" className="text-sm font-semibold text-rio-escuro hover:underline">
                Abrir gerador completo
              </Link>
            </div>

            <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {TIPOS_CONTRATACAO.map((t) => (
                <Link
                  key={t.id}
                  href={`/gerar?tipo=tr&contratacao=${t.id}`}
                  className="flex flex-col justify-between rounded-lg border border-linha bg-white p-4 transition-colors hover:border-rio"
                >
                  <div>
                    <div className="text-xs font-semibold text-rio-escuro">TR PGE</div>
                    <div className="mt-1 text-[14.5px] font-bold text-marinho">{t.rotulo}</div>
                    <p className="mt-1.5 text-xs leading-relaxed text-tinta-2">{t.descricao}</p>
                  </div>
                  <span className="mt-3 text-xs font-semibold text-rio-escuro">Gerar este TR</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Faixa de confiança enxuta */}
        <section className="bg-marinho py-14 text-white">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Conformidade legal e controle antes da assinatura
                </h2>
                <p className="mt-3 max-w-[58ch] text-[15px] leading-relaxed text-[#cbd5e1]">
                  {totalDispositivos} dispositivos da Lei nº 14.133/2021 indexados para conferência automática, trilha de
                  auditoria em hash SHA-256 e preservação integral das cláusulas oficiais na exportação em Word.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 lg:justify-end">
                <Link
                  href="/lei"
                  className="rounded-md border border-[#334155] px-4 py-2.5 text-sm font-semibold text-white hover:border-[#7dd3fc]"
                >
                  Consultar Lei 14.133
                </Link>
                <Link
                  href="/gerar"
                  className="rounded-md bg-rio px-5 py-2.5 text-sm font-semibold text-white hover:bg-rio-escuro"
                >
                  Testar o gerador agora
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ curto */}
        <section id="duvidas" className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-marinho">Dúvidas frequentes</h2>
          <div className="mt-5 divide-y divide-linha border-y border-linha">
            {PERGUNTAS.map(([pergunta, resposta]) => (
              <details key={pergunta} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-marinho">
                  <span>{pergunta}</span>
                  <span aria-hidden="true" className="text-mudo group-open:hidden">
                    +
                  </span>
                  <span aria-hidden="true" className="hidden text-mudo group-open:inline">
                    −
                  </span>
                </summary>
                <p className="mt-2 max-w-[66ch] text-[14px] leading-relaxed text-tinta-2">{resposta}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-linha bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-8 text-xs text-tinta-2 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img src="/logo-csis.jpg" alt="CSIS" className="h-6 w-6 rounded object-cover" />
            <span>
              <strong className="text-marinho">{PRODUTO.nome}</strong> — {PRODUTO.empresa}, {PRODUTO.cidade}
            </span>
          </div>
          <div className="flex flex-wrap gap-5">
            <Link href="/painel" className="hover:text-marinho">
              Painel
            </Link>
            <Link href="/gerar" className="hover:text-marinho">
              Gerador
            </Link>
            <Link href="/precos" className="hover:text-marinho">
              Preços
            </Link>
            <Link href="/lei" className="hover:text-marinho">
              Lei 14.133
            </Link>
            <a href="/proposta" className="hover:text-marinho">
              Proposta técnica
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

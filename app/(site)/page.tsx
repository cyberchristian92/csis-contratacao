import Link from "next/link";
import { DISPOSITIVOS } from "@/lib/corpus";
import { PRODUTO } from "@/lib/config";

// Página de apresentação (vendas). Texto original da CSIS; nada aqui promete o que ainda não existe:
// cada item de segurança e cada etapa do fluxo diz se já está disponível ou se está no roteiro.

const FLUXO: { n: number; titulo: string; texto: string; status: "disponivel" | "roteiro" }[] = [
  { n: 1, titulo: "Formalize a demanda", texto: "DFD com necessidade, quantidade, previsão no PCA e responsável, citando o art. 12 e o art. 18.", status: "disponivel" },
  { n: 2, titulo: "Estude a viabilidade", texto: "ETP com os 13 elementos do art. 18, § 1º, destacando os 5 obrigatórios do § 2º.", status: "disponivel" },
  { n: 3, titulo: "Mapeie os riscos", texto: "Matriz com probabilidade, impacto, mitigação e responsável por cada risco.", status: "disponivel" },
  { n: 4, titulo: "Especifique o objeto", texto: "Termo de Referência com os elementos do art. 6º, XXIII, prontos para o edital.", status: "disponivel" },
  { n: 5, titulo: "Pesquise preços", texto: "Cotações do PNCP e do Compras.gov com memória de cálculo e descarte justificado (art. 23).", status: "roteiro" },
  { n: 6, titulo: "Revise com o jurídico", texto: "Checklist de conformidade por dispositivo e espaço para o parecer, com trilha de quem aprovou.", status: "roteiro" },
  { n: 7, titulo: "Publique o edital", texto: "Minuta vinculada aos artefatos aprovados e envio organizado ao PNCP.", status: "roteiro" },
  { n: 8, titulo: "Acompanhe o contrato", texto: "Vigência, garantias, medições, diário do fiscal e alertas de prorrogação (art. 107).", status: "roteiro" },
  { n: 9, titulo: "Preste contas", texto: "Exportação da trilha completa para controle interno e Tribunal de Contas.", status: "roteiro" },
];

const SEGURANCA: { titulo: string; texto: string; status: "disponivel" | "roteiro" }[] = [
  { titulo: "Citação verificada pelo servidor", texto: "A IA só pode citar dispositivos que estão na base oficial. O sistema confere cada citação e descarta as inventadas antes de mostrar o texto.", status: "disponivel" },
  { titulo: "Hash SHA-256 de cada documento", texto: "Todo artefato gerado sai com impressão digital, modelo de IA e horário. Qualquer alteração posterior fica evidente.", status: "disponivel" },
  { titulo: "Revisão humana obrigatória", texto: "Nenhum documento é exportado sem que cada seção seja marcada como revisada pelo agente público.", status: "disponivel" },
  { titulo: "Processamento no Brasil", texto: "Aplicação hospedada em São Paulo, com tráfego sempre criptografado (HTTPS/TLS).", status: "disponivel" },
  { titulo: "LGPD desde o desenho", texto: "O formulário orienta a não inserir dados pessoais, e o sistema não guarda o conteúdo dos processos sem necessidade (Lei 13.709/2018).", status: "disponivel" },
  { titulo: "Login com MFA e gov.br", texto: "Acesso individual com segundo fator e perfis por função: requisitante, planejamento, jurídico e autoridade.", status: "roteiro" },
  { titulo: "Trilha de auditoria imutável", texto: "Cada evento encadeado por hash ao anterior, com carimbo do tempo. Nenhuma versão é sobrescrita.", status: "roteiro" },
  { titulo: "Assinatura ICP-Brasil", texto: "Assinatura vinculada ao hash exato da versão aprovada, com validade jurídica.", status: "roteiro" },
  { titulo: "Testes de intrusão e resposta a incidentes", texto: "Pentest periódico pela própria equipe de cibersegurança da CSIS, plano de resposta e comunicação de incidentes.", status: "roteiro" },
];

const FAQ: [string, string][] = [
  ["A IA substitui o servidor?", "Não. Ela redige a minuta e mostra de onde veio cada trecho. A decisão, a revisão e a assinatura continuam com o agente público, como exige a lei."],
  ["E se a IA inventar um artigo de lei?", "O sistema confere cada citação contra a base oficial da Lei 14.133. Citação que não existe é descartada, e o parágrafo sem fonte fica destacado em amarelo para revisão."],
  ["Os dados do órgão são usados para treinar a IA?", "Na versão contratada, a IA roda em provedores com contrato de não retenção de dados. Na demonstração pública, pedimos que use apenas dados fictícios ou públicos."],
  ["Como um órgão pode contratar?", "Por pregão eletrônico, por adesão a ata de registro de preços ou por contrato público de solução inovadora (Lei Complementar 182/2021), conforme a realidade de cada órgão. Nossa equipe orienta o caminho."],
  ["Funciona para municípios pequenos do interior?", "Sim. O sistema roda no navegador, sem instalação, e considera peculiaridades do Norte, como logística fluvial e sazonalidade das cheias, quando o processo indica."],
];

function Selo({ status }: { status: "disponivel" | "roteiro" }) {
  return status === "disponivel" ? (
    <span className="rounded-full bg-rio-claro px-2 py-0.5 text-[11px] font-semibold text-rio-escuro">✓ disponível</span>
  ) : (
    <span className="rounded-full bg-linha px-2 py-0.5 text-[11px] font-semibold text-tinta-2">no roteiro</span>
  );
}

export default function Inicio() {
  const total = DISPOSITIVOS.length.toLocaleString("pt-BR");
  return (
    <div className="bg-white">
      {/* Cabeçalho */}
      <header className="sticky top-0 z-20 bg-marinho/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5 font-bold">
            <img src="/logo-csis.jpg" alt="CSIS" className="h-9 w-9 rounded-lg object-cover" />
            {PRODUTO.nome}
          </Link>
          <nav className="ml-auto hidden gap-6 text-sm text-[#cfd8e6] md:flex">
            <a href="#como-funciona" className="hover:text-white">Como funciona</a>
            <a href="#seguranca" className="hover:text-white">Segurança</a>
            <a href="#norte" className="hover:text-white">Feito no Norte</a>
            <a href="#perguntas" className="hover:text-white">Perguntas</a>
          </nav>
          <Link href="/painel" className="ml-auto rounded-lg bg-rio px-3.5 py-2 text-sm font-semibold hover:bg-rio-escuro md:ml-4">Acessar o sistema</Link>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-marinho text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 md:grid-cols-[1.15fr_1fr]">
          <div>
            <span className="rounded-full border border-[#22324d] px-3 py-1 text-xs text-[#8fa0b8]">IA para contratações públicas · feita por especialistas em cibersegurança</span>
            <h1 className="mt-5 text-4xl font-bold leading-tight md:text-[46px]">
              Do DFD ao Termo de Referência <span className="text-[#7fd3f0]">em minutos, não em semanas</span>.
            </h1>
            <p className="mt-4 text-lg font-semibold text-white">
              Cada citação conferida na Lei 14.133. Cada documento com hash, revisão humana e dados no Brasil.
            </p>
            <p className="mt-3 max-w-xl text-[15px] text-[#cfd8e6]">
              O copiloto da CSIS redige DFD, ETP com os 13 elementos legais, Mapa de Riscos e TR. Descarta citação inventada,
              destaca o que não tem fonte e entrega ao jurídico um rascunho que se defende sozinho.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/gerar?tipo=etp" className="rounded-lg bg-rio px-5 py-2.5 font-semibold hover:bg-rio-escuro">Gerar um ETP agora</Link>
              <a href="/prototipo" className="rounded-lg border border-[#3b4d6b] px-5 py-2.5 hover:bg-marinho-2">Ver o sistema completo</a>
            </div>
            <p className="mt-3 text-xs text-[#8fa0b8]">Demonstração gratuita, sem cadastro. Use dados fictícios ou públicos.</p>
          </div>

          {/* Amostra de documento com citações, no estilo do editor */}
          <div className="rounded-xl bg-white p-5 text-marinho shadow-2xl">
            <div className="mb-3 flex items-center justify-between font-sans text-xs">
              <b>ETP · Óleo diesel para embarcações</b>
              <span className="rounded-full bg-alerta px-2 py-0.5 font-semibold text-alerta-borda">rascunho</span>
            </div>
            <div className="font-serif text-[14px] leading-relaxed">
              <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-tinta-2">Parcelamento</p>
              <p className="mt-1">
                Recomenda-se o parcelamento por lote de entrega, por ser técnica e economicamente viável{" "}
                <span className="whitespace-nowrap rounded-[5px] bg-rio-claro px-1.5 py-px font-sans text-[11px] text-rio-escuro">Lei 14.133, art. 40, V, b</span>
              </p>
              <p className="mt-3 font-sans text-[11px] font-semibold uppercase tracking-wide text-tinta-2">Logística</p>
              <p className="mt-1">
                As entregas em Breves dependem do regime de cheias, o que justifica prazo diferenciado{" "}
                <span className="whitespace-nowrap rounded-[5px] bg-[#e8efff] px-1.5 py-px font-sans text-[11px] text-[#1d4ed8]">Informado: local</span>
              </p>
              <p className="mt-3 border-b-2 border-dashed border-alerta-borda bg-alerta px-2 py-1">
                O preço do diesel deve subir 10% no próximo semestre.
                <span className="block font-sans text-[11px] text-alerta-borda">Sem fonte verificada: revisar ou remover</span>
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-linha pt-3 font-sans text-[11px] text-mudo">
              <span><b className="text-marinho">92%</b> com fonte</span>
              <span><b className="text-marinho">1</b> citação inventada descartada</span>
              <span className="font-mono">SHA-256 7c1e…f04b</span>
            </div>
          </div>
        </div>
      </section>

      {/* Faixa de provas concretas (sem números inventados) */}
      <section className="border-b border-linha bg-fundo">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-center sm:grid-cols-2 lg:grid-cols-4">
          {[
            [total, "dispositivos da Lei 14.133 na base, com texto literal do Planalto"],
            ["13", "elementos do ETP (art. 18, § 1º) conferidos automaticamente"],
            ["0", "citações inventadas chegam ao documento"],
            ["100%", "das seções com revisão humana registrada antes de exportar"],
          ].map(([v, l]) => (
            <div key={l}>
              <div className="text-3xl font-bold text-rio-escuro">{v}</div>
              <div className="mt-1 text-[13px] text-tinta-2">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Diferencial */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <p className="text-xs font-semibold uppercase tracking-widest text-rio">Por que a CSIS</p>
        <h2 className="mt-2 max-w-3xl text-3xl font-bold">IA genérica escreve bonito. Contratação pública precisa escrever certo, e provar de onde tirou.</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-linha p-5">
            <h3 className="font-semibold text-tinta-2">Assistente de IA comum</h3>
            <ul className="mt-3 space-y-2 text-[14px] text-tinta-2">
              <li>✗ Pode citar artigo que não existe ou que foi revogado</li>
              <li>✗ Não diz de onde tirou cada afirmação</li>
              <li>✗ Mistura dados do processo com suposições</li>
              <li>✗ Nenhum registro de quem revisou o quê</li>
            </ul>
          </div>
          <div className="rounded-xl border border-[#c3e6f3] bg-gradient-to-b from-[#eef9fd] to-white p-5">
            <h3 className="font-semibold">{PRODUTO.nome}</h3>
            <ul className="mt-3 space-y-2 text-[14px]">
              <li>✓ Só cita o que está na base oficial, e o sistema confere</li>
              <li>✓ Cada parágrafo mostra a lei ou o dado informado que o sustenta</li>
              <li>✓ O que falta vira pendência marcada [A COMPLETAR], nunca invenção</li>
              <li>✓ Hash, modelo, horário e revisão registrados em cada documento</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Fluxo */}
      <section id="como-funciona" className="bg-fundo">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <p className="text-xs font-semibold uppercase tracking-widest text-rio">Como funciona</p>
          <h2 className="mt-2 text-3xl font-bold">Da demanda à prestação de contas, num fluxo só</h2>
          <p className="mt-3 max-w-2xl text-[15px] text-tinta-2">
            Começamos pelo planejamento, onde a IA mais economiza tempo. As próximas etapas entram no mesmo fluxo, com a mesma regra: tudo com fonte e tudo registrado.
          </p>
          <div className="mt-8 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {FLUXO.map((e) => (
              <div key={e.n} className="rounded-xl border border-linha bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-marinho text-xs font-bold text-white">{e.n}</span>
                  <Selo status={e.status} />
                </div>
                <h3 className="mt-3 font-semibold">{e.titulo}</h3>
                <p className="mt-1 text-[13px] text-tinta-2">{e.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Segurança */}
      <section id="seguranca" className="bg-marinho text-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7fd3f0]">Cibersegurança de verdade</p>
          <h2 className="mt-2 max-w-3xl text-3xl font-bold">Rapidez não pode custar a segurança do processo</h2>
          <p className="mt-3 max-w-2xl text-[15px] text-[#cfd8e6]">
            A CSIS é uma empresa de cibersegurança. Por isso o Contrata+ trata cada documento público como evidência: íntegro, rastreável e protegido contra adulteração e vazamento.
            Abaixo, o que já funciona hoje e o que está no roteiro de implantação.
          </p>
          <div className="mt-8 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {SEGURANCA.map((s) => (
              <div key={s.titulo} className="rounded-xl border border-[#22324d] bg-marinho-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">⛨ {s.titulo}</h3>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.status === "disponivel" ? "bg-rio text-white" : "bg-[#22324d] text-[#8fa0b8]"}`}>
                    {s.status === "disponivel" ? "✓ disponível" : "no roteiro"}
                  </span>
                </div>
                <p className="mt-2 text-[13px] text-[#cfd8e6]">{s.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Norte */}
      <section id="norte" className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rio">Feito no Norte</p>
          <h2 className="mt-2 text-3xl font-bold">Pensado para a realidade de quem compra na Amazônia</h2>
          <p className="mt-3 text-[15px] text-tinta-2">
            Ferramentas do Sul e do Sudeste ignoram o que pesa aqui: entrega por balsa, prazos que mudam com a cheia, poucos fornecedores locais.
            O {PRODUTO.nome} considera essas peculiaridades do local de execução, como manda o art. 23, sempre que os dados do processo indicam.
          </p>
          <p className="mt-3 text-[15px] text-tinta-2">Equipe em {PRODUTO.cidade}, perto dos órgãos que atende.</p>
        </div>
        <div className="grid grid-cols-2 gap-3.5">
          {[
            ["Logística fluvial", "prazos e custos de frete por rio"],
            ["Sazonalidade", "cheia e vazante no planejamento"],
            ["Mercado local", "poucos fornecedores e parcelamento"],
            ["Atendimento", "suporte e capacitação na região"],
          ].map(([t, d]) => (
            <div key={t} className="rounded-xl border border-linha bg-fundo p-4">
              <div className="font-semibold">{t}</div>
              <div className="mt-1 text-[13px] text-tinta-2">{d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Perguntas */}
      <section id="perguntas" className="bg-fundo">
        <div className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="text-3xl font-bold">Perguntas frequentes</h2>
          <div className="mt-6 space-y-3">
            {FAQ.map(([p, r]) => (
              <details key={p} className="rounded-xl border border-linha bg-white p-4">
                <summary className="cursor-pointer font-semibold">{p}</summary>
                <p className="mt-2 text-[14px] text-tinta-2">{r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Chamada final */}
      <section className="bg-marinho text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 text-center">
          <h2 className="text-3xl font-bold">Seu próximo ETP pode ficar pronto antes do café esfriar</h2>
          <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#cfd8e6]">
            Teste agora com dados fictícios ou públicos, sem cadastro. Ou veja o sistema completo, com painel, contratos e auditoria.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/gerar?tipo=etp" className="rounded-lg bg-rio px-5 py-2.5 font-semibold hover:bg-rio-escuro">Gerar um ETP agora</Link>
            <a href="/prototipo" className="rounded-lg border border-[#3b4d6b] px-5 py-2.5 hover:bg-marinho-2">Ver o sistema completo</a>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#22324d] bg-marinho text-[#8fa0b8]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs">
          <span className="flex items-center gap-2">
            <img src="/logo-csis.jpg" alt="" className="h-6 w-6 rounded object-cover" />
            {PRODUTO.empresa} · {PRODUTO.cidade}
          </span>
          <span>A IA auxilia; a responsabilidade pelo documento é do agente público que o revisa e assina.</span>
        </div>
      </footer>
    </div>
  );
}

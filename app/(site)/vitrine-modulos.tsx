"use client";

import { useState } from "react";
import Link from "next/link";

const MODULOS = [
  {
    id: "planejamento",
    titulo: "Documentos em Minutos",
    subtitulo: "DFD, ETP, Riscos, TR, Edital e Parecer",
    beneficio: "Elimine a folha em branco e reduza retrabalho com minutas já estruturadas na Lei 14.133.",
    descricao:
      "Informe o que o órgão precisa contratar e o sistema redige DFD, PCA, ETP (com os 13 elementos legais), Mapa de Riscos, Termo de Referência, Edital e apoio ao Parecer Jurídico. Cada parágrafo vem acompanhado da fonte que o sustenta — para o servidor revisar e aprovar com rapidez e segurança.",
    itens: [
      "Redução drástica do tempo entre a demanda inicial e a publicação do edital",
      "Checklist automático para evitar devoluções por falta de item obrigatório",
      "Edição direta por seção e exportação pronta para Word (.doc), Markdown e PDF",
    ],
    ctaTexto: "Testar geração de ETP →",
    ctaHref: "/gerar?tipo=etp",
    tecnicoTitulo: "Como garantimos confiabilidade jurídica",
    linhas: [
      ["Conferência em base oficial", "1.435 dispositivos literais da Lei nº 14.133/2021 indexados"],
      ["Filtro anti-alucinação", "Citações inventadas são descartadas antes de aparecer na tela"],
      ["Sinalização transparente", "Trecho sem fonte fica em destaque para decisão do servidor"],
    ],
  },
  {
    id: "precos",
    titulo: "Pesquisa de Preços Rápida",
    subtitulo: "Cotações oficiais e memória de cálculo",
    beneficio: "Transforme horas de planilhas e buscas manuais em uma pesquisa saneada em poucos cliques.",
    descricao:
      "Busque referências reais de compras públicas no Compras.gov.br por item ou UF, identifique automaticamente preços fora da curva ou itens diferentes misturados na pesquisa e gere a memória de cálculo pronta para anexar ao processo — e já envie o valor estimado direto para o ETP e o TR.",
    itens: [
      "Consulta direta a compras homologadas de órgãos públicos no Brasil e no Norte",
      "Descarte justificado de preços excessivos, inexequíveis ou divergentes",
      "Relatório de memória de cálculo exportável e vínculo direto com o ETP",
    ],
    ctaTexto: "Pesquisar preços agora →",
    ctaHref: "/precos",
    tecnicoTitulo: "Critérios técnicos aplicados no cálculo",
    linhas: [
      ["Base oficial + contingência", "API Dados Abertos Compras.gov.br (CATMAT / art. 23)"],
      ["Saneamento estatístico", "Tukey IQR, média, mediana, desvio padrão e CV (IN 65/2021)"],
      ["Bloqueio de erro comum", "Sinaliza quando código CATMAT diverge dentro do mesmo PDM"],
    ],
  },
  {
    id: "contratos",
    titulo: "Contratos sob Controle",
    subtitulo: "Alertas de prazo, fiscalização e aditivos",
    beneficio: "Nunca mais seja pego de surpresa por contrato vencendo, garantia expirada ou falha sem registro.",
    descricao:
      "Centralize contratos vigentes, saldos e prazos em um só painel. O fiscal registra ocorrências, medições e atestes no Diário do Fiscal — e, quando precisar notificar a empresa ou propor prorrogação, já gera o relatório fundamentado com todo o histórico.",
    itens: [
      "Alertas antecipados de vencimento de vigência e expiração de garantia",
      "Diário do fiscal simples para comprovar ocorrências, atrasos e atestes",
      "Apoio pronto para notificações (art. 158) e termos aditivos (art. 124)",
    ],
    ctaTexto: "Ver gestão de contratos →",
    ctaHref: "/contratos",
    tecnicoTitulo: "Lastro probatório na execução",
    linhas: [
      ["Evidência íntegra", "Cada registro no diário gera impressão digital SHA-256"],
      ["Rito legal assistido", "Apoio à prorrogação (art. 107) e apuração de sanções (art. 158)"],
      ["Rastreabilidade contínua", "Histórico do fiscal conectado à trilha geral do processo"],
    ],
  },
  {
    id: "auditoria",
    titulo: "Segurança para Quem Assina",
    subtitulo: "Histórico completo, versões e auditoria",
    beneficio: "Tenha resposta imediata e documentada se o Controle Interno, a CGE ou o TCE questionarem o processo.",
    descricao:
      "Cada versão gerada ou editada fica preservada com autor, perfil, data e comparação clara do que mudou. O órgão acompanha exatamente quem participou de cada etapa e exporta toda a trilha do processo em segundos.",
    itens: [
      "Segregação de funções clara entre requisitante, planejamento, jurídico e fiscal",
      "Comparação visual de versões para revisar mudanças sem perder nada",
      "Exportação organizada para auditoria interna e órgãos de controle",
    ],
    ctaTexto: "Ver trilha e verificador →",
    ctaHref: "/auditoria",
    tecnicoTitulo: "Arquitetura criptográfica de integridade",
    linhas: [
      ["Trilha hash-chain (SHA-256)", "Cada evento encadeado ao anterior em registro append-only"],
      ["Verificação ponta a ponta", "Detector imediato de qualquer alteração retroativa nos logs"],
      ["Implantação dedicada", "Pronto para integrar gov.br, MFA e carimbo do tempo ICP-Brasil"],
    ],
  },
] as const;

export default function VitrineModulos() {
  const [ativo, setAtivo] = useState<string>(MODULOS[0].id);
  const mod = MODULOS.find((m) => m.id === ativo) ?? MODULOS[0];

  return (
    <div className="mt-8">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {MODULOS.map((m) => {
          const sel = m.id === mod.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setAtivo(m.id)}
              className={`rounded-xl border px-4 py-3 text-left transition-all ${
                sel
                  ? "border-rio bg-marinho text-white shadow-sm"
                  : "border-linha bg-white text-marinho hover:border-rio"
              }`}
            >
              <div className="text-sm font-bold">{m.titulo}</div>
              <div className={`mt-0.5 text-[11.5px] ${sel ? "text-[#9fb3c8]" : "text-mudo"}`}>{m.subtitulo}</div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-6 rounded-2xl border border-linha bg-white p-6 md:grid-cols-[1.2fr_1fr] md:p-8">
        <div>
          <span className="inline-flex rounded-full bg-rio-claro px-2.5 py-0.5 text-[11px] font-semibold text-rio-escuro">
            {mod.subtitulo}
          </span>
          <h3 className="mt-3 text-2xl font-bold text-marinho">{mod.beneficio}</h3>
          <p className="mt-2.5 text-[15px] leading-relaxed text-tinta-2">{mod.descricao}</p>
          <ul className="mt-4 space-y-2 text-[14px] text-marinho">
            {mod.itens.map((it) => (
              <li key={it} className="flex items-start gap-2">
                <span className="font-bold text-rio">✓</span>
                <span>{it}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <Link
              href={mod.ctaHref}
              className="inline-flex items-center rounded-lg bg-rio px-4 py-2.5 text-sm font-semibold text-white hover:bg-rio-escuro"
            >
              {mod.ctaTexto}
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#22324d] bg-marinho p-5 text-white">
          <div>
            <div className="flex items-center justify-between text-xs text-[#8fa0b8]">
              <span>{mod.tecnicoTitulo}</span>
              <span className="rounded-full bg-rio/20 px-2 py-0.5 text-[10.5px] font-semibold text-[#7fd3f0]">
                ativo no sistema
              </span>
            </div>
            <div className="mt-4 space-y-3">
              {mod.linhas.map(([k, v]) => (
                <div key={k} className="rounded-lg border border-[#22324d] bg-marinho-2 p-3">
                  <div className="text-xs font-semibold text-[#7fd3f0]">{k}</div>
                  <div className="mt-1 text-[13px] text-[#e6eef6]">{v}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 border-t border-[#22324d] pt-3 text-[11px] text-[#8fa0b8]">
            Mesmo ambiente para planejamento, pesquisa de preços, contratos e auditoria.
          </div>
        </div>
      </div>
    </div>
  );
}

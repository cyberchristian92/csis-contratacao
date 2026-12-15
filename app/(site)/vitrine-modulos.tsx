"use client";

import { useState } from "react";
import Link from "next/link";

const MODULOS = [
  {
    id: "planejamento",
    titulo: "Planejamento Inteligente",
    subtitulo: "8 artefatos com citação verificada",
    descricao:
      "Redação assistida por IA para DFD, PCA, ETP (13 elementos do art. 18, § 1º), Mapa de Riscos, Termo de Referência, Edital, Apoio ao Parecer Jurídico e Relatórios de Fiscalização. Citações fora da base oficial são descartadas antes de chegar à tela.",
    itens: [
      "Conferência automática dos 1.435 dispositivos da Lei nº 14.133/2021",
      "Edição por seção com criação automática de nova versão SHA-256",
      "Checklist obrigatório e exportação em Word (.doc), Markdown e PDF",
    ],
    ctaTexto: "Abrir gerador de artefatos →",
    ctaHref: "/gerar?tipo=etp",
    destaqueTitulo: "ETP · Verificação anti-alucinação",
    linhas: [
      ["Seção VIII · Parcelamento", "Lei 14.133, art. 40, V, b · conferido"],
      ["Seção VI · Valor estimado", "Informado: Pesquisa Compras.gov.br"],
      ["Trecho sem fonte", "Marcado em amarelo para revisão humana"],
    ],
  },
  {
    id: "precos",
    titulo: "Pesquisa de Preços",
    subtitulo: "Compras.gov.br + saneamento (art. 23)",
    descricao:
      "Consulta direta ao catálogo CATMAT e às contratações públicas no Compras.gov.br, com detecção automática de itens divergentes no PDM, descarte estatístico de preços excessivos ou inexequíveis e memória de cálculo exportável.",
    itens: [
      "Cálculo automático de média, mediana, desvio padrão e coeficiente de variação",
      "Inclusão de cotações complementares (PNCP e fornecedores) com justificativa",
      "Envio direto do valor saneado para o ETP e Termo de Referência",
    ],
    ctaTexto: "Pesquisar preços agora →",
    ctaHref: "/precos",
    destaqueTitulo: "Saneamento estatístico · CATMAT 461819",
    linhas: [
      ["Detecção PDM", "Item divergente (A3 vs A4) sinalizado e isolado"],
      ["Outliers (Tukey IQR)", "Excessivos e inexequíveis separados com motivo"],
      ["Estimador recomendado", "Mediana quando CV > 25% (IN SEGES 65/2021)"],
    ],
  },
  {
    id: "auditoria",
    titulo: "Auditoria e Versões",
    subtitulo: "Hash chain SHA-256 + diff",
    descricao:
      "Trilha append-only em que cada evento referencia criptograficamente o hash do evento anterior. Nenhuma versão é sobrescrita: auditores e controle interno comparam versões linha a linha e validam a integridade da cadeia em um clique.",
    itens: [
      "Verificador de integridade ponta a ponta contra adulteração",
      "Comparador de versões (diff) entre minutas geradas e editadas",
      "Segregação de funções por perfil e exportação JSON/PDF para TCE",
    ],
    ctaTexto: "Abrir trilha e verificador →",
    ctaHref: "/auditoria",
    destaqueTitulo: "Cadeia íntegra · SHA-256 encadeado",
    linhas: [
      ["Encadeamento", "evento #n referencia hash(evento #n-1)"],
      ["Teste de adulteração", "Qualquer alteração retroativa quebra a verificação"],
      ["Pacote de controle", "Exportação estruturada para Controle Interno e TCE"],
    ],
  },
  {
    id: "contratos",
    titulo: "Execução Contratual",
    subtitulo: "Vigência, diário do fiscal e art. 158",
    descricao:
      "Acompanhe prazos de vigência, garantias, saldo financeiro e o diário do fiscal com registro de medições, atestes e ocorrências com hash SHA-256 de evidências — gerando relatórios de fiscalização e termos aditivos com base legal.",
    itens: [
      "Alertas automáticos de vencimento (art. 107) e expiração de garantia",
      "Diário do fiscal com evidências e hash de integridade",
      "Apoio ao rito de notificação e penalidades (art. 158) e aditivos (art. 124)",
    ],
    ctaTexto: "Gerenciar contratos →",
    ctaHref: "/contratos",
    destaqueTitulo: "Diário do Fiscal · Lei 14.133, art. 117",
    linhas: [
      ["Vencimento ≤ 60 dias", "Alerta preventivo para prorrogação (art. 107)"],
      ["Ocorrência registrada", "Evidência vinculada com hash SHA-256"],
      ["Relatório automático", "Exporta histórico direto para minuta de fiscalização"],
    ],
  },
] as const;

export default function VitrineModulos() {
  const [ativo, setAtivo] = useState<string>(MODULOS[0].id);
  const mod = MODULOS.find((m) => m.id === ativo) ?? MODULOS[0];

  return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-2">
        {MODULOS.map((m) => {
          const sel = m.id === mod.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setAtivo(m.id)}
              className={`rounded-xl border px-4 py-2.5 text-left transition-all ${
                sel
                  ? "border-rio bg-marinho text-white shadow-sm"
                  : "border-linha bg-white text-marinho hover:border-rio"
              }`}
            >
              <div className="text-sm font-semibold">{m.titulo}</div>
              <div className={`text-[11.5px] ${sel ? "text-[#9fb3c8]" : "text-mudo"}`}>{m.subtitulo}</div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-6 rounded-2xl border border-linha bg-white p-6 md:grid-cols-[1.2fr_1fr] md:p-8">
        <div>
          <span className="inline-flex rounded-full bg-rio-claro px-2.5 py-0.5 text-[11px] font-semibold text-rio-escuro">
            {mod.subtitulo}
          </span>
          <h3 className="mt-3 text-2xl font-bold text-marinho">{mod.titulo}</h3>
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
              <span>{mod.destaqueTitulo}</span>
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
            Integrado ao mesmo processo administrativo, com trilha SHA-256 única.
          </div>
        </div>
      </div>
    </div>
  );
}

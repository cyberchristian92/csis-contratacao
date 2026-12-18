"use client";

import { useState } from "react";
import Link from "next/link";

const MODULOS = [
  {
    id: "documentos",
    aba: "Documentos PGE",
    titulo: "Minutas completas nos modelos oficiais da PGE",
    descricao:
      "Informe o objeto da compra e gere DFD, ETP, Mapa de Riscos e os cinco modelos de Termo de Referência. O texto é estruturado na Lei 14.133/2021 e exportado em Word preservando todas as cláusulas fixas.",
    pontos: [
      "Escolha automática do Termo de Referência ideal pelo objeto informado",
      "Cada parágrafo aponta o artigo da Lei 14.133/2021 ou o dado do processo",
      "Exportação direta em Word (.docx) pronto para revisão e protocolo",
    ],
    ctaTexto: "Gerar documento agora",
    ctaHref: "/gerar",
  },
  {
    id: "precos",
    aba: "Pesquisa de Preços",
    titulo: "Cotações oficiais saneadas em poucos cliques",
    descricao:
      "Consulte compras públicas homologadas no Compras.gov.br por item e estado, descarte automaticamente valores fora da curva e envie a memória de cálculo direto para o ETP e o TR.",
    pontos: [
      "Busca real em contratações públicas com filtro por UF (como PA)",
      "Identificação de preços distorcidos e cálculo de média e mediana",
      "Relatório de memória de cálculo pronto para anexar ao processo",
    ],
    ctaTexto: "Pesquisar preços",
    ctaHref: "/precos",
  },
  {
    id: "contratos",
    aba: "Contratos",
    titulo: "Prazos, saldo e diário do fiscal sob controle",
    descricao:
      "Acompanhe contratos vigentes em um único painel, receba alertas de vencimento e registre entregas, medições e ocorrências com lastro para notificações e termos aditivos.",
    pontos: [
      "Alertas antecipados de vigência e vencimento de garantias",
      "Diário do fiscal simples para comprovar ocorrências e atestes",
      "Apoio pronto para prorrogações (art. 107) e aditivos (art. 124)",
    ],
    ctaTexto: "Abrir gestão de contratos",
    ctaHref: "/contratos",
  },
  {
    id: "auditoria",
    aba: "Auditoria e Versões",
    titulo: "Segurança jurídica e histórico completo para quem assina",
    descricao:
      "Cada edição cria uma nova versão sem apagar as anteriores. Compare alterações lado a lado, controle permissões por perfil e comprove a integridade de todo o processo.",
    pontos: [
      "Comparação visual de versões entre rascunho, revisão e aprovação",
      "Perfis separados para requisitante, planejamento, jurídico, fiscal e auditor",
      "Trilha de auditoria pronta para controle interno e TCE",
    ],
    ctaTexto: "Ver auditoria e versões",
    ctaHref: "/auditoria",
  },
] as const;

export default function VitrineModulos() {
  const [ativo, setAtivo] = useState<string>(MODULOS[0].id);
  const mod = MODULOS.find((m) => m.id === ativo) ?? MODULOS[0];

  return (
    <div className="mt-8 rounded-lg border border-linha bg-white">
      <div role="tablist" aria-label="Soluções da plataforma" className="grid border-b border-linha sm:grid-cols-2 lg:grid-cols-4">
        {MODULOS.map((m) => {
          const selecionado = m.id === mod.id;
          return (
            <button
              key={m.id}
              role="tab"
              aria-selected={selecionado}
              type="button"
              onClick={() => setAtivo(m.id)}
              className={`border-b-2 px-5 py-3.5 text-left text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-rio ${
                selecionado
                  ? "border-rio bg-fundo text-marinho"
                  : "border-transparent text-tinta-2 hover:bg-fundo/60 hover:text-marinho"
              }`}
            >
              {m.aba}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-center">
        <div className="max-w-[64ch]">
          <h3 className="text-xl font-bold text-marinho sm:text-2xl">{mod.titulo}</h3>
          <p className="mt-2.5 text-[15px] leading-relaxed text-tinta-2">{mod.descricao}</p>

          <ul className="mt-4 space-y-2 text-[14px] text-marinho">
            {mod.pontos.map((ponto) => (
              <li key={ponto} className="flex items-start gap-2.5">
                <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rio" />
                <span>{ponto}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="shrink-0">
          <Link
            href={mod.ctaHref}
            className="inline-flex items-center rounded-md bg-rio px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-rio-escuro focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rio"
          >
            {mod.ctaTexto}
          </Link>
        </div>
      </div>
    </div>
  );
}

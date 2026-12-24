import { z } from "zod";

// Dados do órgão, cadastrados uma vez e reaproveitados em todas as contratações.
// Por enquanto ficam salvos no navegador (localStorage); quando houver login/banco, vão para o servidor.
export const CAMPOS_CADASTRO = [
  { grupo: "Órgão", id: "orgao", rotulo: "Nome do órgão", exemplo: "Secretaria de Estado de Administração" },
  { grupo: "Órgão", id: "sigla", rotulo: "Sigla", exemplo: "SEAD" },
  { grupo: "Órgão", id: "cnpj", rotulo: "CNPJ", exemplo: "00.000.000/0001-00" },
  { grupo: "Órgão", id: "endereco", rotulo: "Endereço completo com CEP (local de entrega)", exemplo: "Av. Nazaré, 871, Nazaré, Belém/PA, CEP 66035-170" },
  { grupo: "Órgão", id: "cidade", rotulo: "Cidade (UF)", exemplo: "Belém (PA)" },
  { grupo: "Órgão", id: "horario", rotulo: "Horário de recebimento", exemplo: "8h às 14h, dias úteis" },
  { grupo: "Setores", id: "unidadeCompras", rotulo: "Unidade de compras", exemplo: "Núcleo de Licitações e Contratos" },
  { grupo: "Setores", id: "unidadeRequisitante", rotulo: "Unidade requisitante (padrão)", exemplo: "Diretoria Administrativa" },
  { grupo: "Pessoas", id: "responsavelNome", rotulo: "Servidor que assina os documentos", exemplo: "Maria da Silva" },
  { grupo: "Pessoas", id: "responsavelCargo", rotulo: "Cargo e matrícula do servidor", exemplo: "Diretora Administrativa, matrícula 5555555/1" },
  { grupo: "Pessoas", id: "autoridade", rotulo: "Autoridade competente (nome e cargo)", exemplo: "João Souza, Secretário de Estado" },
  { grupo: "Pessoas", id: "fiscal", rotulo: "Fiscal / gestor de contratos (nome e cargo)", exemplo: "Ana Lima, Gerente de Patrimônio" },
  { grupo: "Orçamento", id: "funcional", rotulo: "Funcional programática", exemplo: "04.122.1297.8338" },
  { grupo: "Orçamento", id: "elemento", rotulo: "Elemento de despesa", exemplo: "33.90.30" },
  { grupo: "Orçamento", id: "fonte", rotulo: "Fonte do recurso", exemplo: "01500000001" },
  { grupo: "Orçamento", id: "pca", rotulo: "Plano de Contratações Anual", exemplo: "PCA 2027 aprovado (ou: ainda não há PCA aprovado)" },
  { grupo: "Pagamento", id: "prazoPagamento", rotulo: "Prazo de pagamento (dias após a nota fiscal)", exemplo: "30" },
  { grupo: "Outros", id: "observacoes", rotulo: "Regras e costumes do órgão", exemplo: "Entregas por via fluvial para unidades do interior; contratos anteriores com garantia de 5%" },
] as const;

export type CampoCadastro = (typeof CAMPOS_CADASTRO)[number]["id"];

export const CadastroSchema = z.record(z.string(), z.string().max(2000)).default({});
export type Cadastro = Record<string, string>;

export function cadastroComoTexto(c: Cadastro): string {
  const linhas = CAMPOS_CADASTRO.filter((f) => (c[f.id] ?? "").trim()).map((f) => `- ${f.rotulo}: ${c[f.id].trim()}`);
  return linhas.length ? linhas.join("\n") : "(o órgão ainda não preencheu o cadastro)";
}

export function cadastroIncompleto(c: Cadastro): string[] {
  const essenciais: CampoCadastro[] = ["orgao", "endereco", "cidade", "responsavelNome", "responsavelCargo", "unidadeCompras"];
  return CAMPOS_CADASTRO.filter((f) => essenciais.includes(f.id) && !(c[f.id] ?? "").trim()).map((f) => f.rotulo);
}

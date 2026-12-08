import type { TipoAssento } from "./assentos";

export const STATUS_INGRESSO = ["VALIDO", "CANCELADO"] as const;
export type StatusIngresso = (typeof STATUS_INGRESSO)[number];

export const MOTIVOS_REIMPRESSAO = [
  "PERDA_DANO",
  "FALHA_IMPRESSAO",
  "VIA_ERRADA",
] as const;
export type MotivoReimpressao = (typeof MOTIVOS_REIMPRESSAO)[number];

export const NECESSIDADES_OPERACIONAIS = [
  "CADEIRANTE",
  "OBESIDADE",
  "FISICA",
] as const;
export type NecessidadeOperacional =
  (typeof NECESSIDADES_OPERACIONAIS)[number];

export const INGRESSO_LIMITE_ASSENTOS = 5;
export const INGRESSO_MAX_DEPENDENTES = 4;

export const INGRESSO_ROLES = {
  read: "ingressos:read",
  emit: "ingressos:emitir",
  reprint: "ingressos:reimprimir",
  cancel: "ingressos:cancelar",
  exchange: "ingressos:trocar-assento",
} as const;

export const STATUS_EVENTO = [
  "NAO_INICIADO",
  "EM_ANDAMENTO",
  "CONCLUIDO",
  "CANCELADO",
  "DESABILITADO",
] as const;
export type StatusEvento = (typeof STATUS_EVENTO)[number];

export interface EventoResumoDto {
  id: string;
  titulo: string;
  /** ISO 8601 */
  inicio: string;
  /** ISO 8601 */
  fim: string;
  antecedenciaEmissaoHoras: number;
  toleranciaEmissaoMinutos: number;
  status: StatusEvento;
  /** Calculado pelo backend para facilitar o badge da tela. */
  janelaEmissaoAberta?: boolean;
}

export interface DependenteResumoDto {
  id: number;
  nome: string;
  /** ISO 8601 */
  dataNascimento: string;
  grauParentesco: string;
  necessidade: NecessidadeOperacional | null;
}

export interface EspectadorResumoDto {
  id: number;
  nome: string;
  /** Somente dígitos. */
  cpf: string;
  /** ISO 8601 */
  dataNascimento: string;
  ativo: boolean;
  necessidade: NecessidadeOperacional | null;
  dependentes: DependenteResumoDto[];
}

export interface CriarEspectadorRapidoDto {
  nome: string;
  /** Somente dígitos; 11 caracteres. */
  cpf: string;
  /** ISO 8601 (data). */
  dataNascimento: string;
  telefone: string;
  email: string;
  cep: string;
  endereco: string;
  bairro: string;
  sexo?: string | null;
  necessidade?: NecessidadeOperacional | null;
}

export interface CriarDependenteRapidoDto {
  nome: string;
  /** ISO 8601 (data). */
  dataNascimento: string;
  grauParentesco: string;
  necessidade?: NecessidadeOperacional | null;
}

export interface AssentoDoIngressoDto {
  assentoId: string;
  /** null/ausente = assento do titular. */
  dependenteId?: number | null;
}

export interface EmitirIngressoDto {
  eventoId: string;
  espectadorId: number;
  assentos: AssentoDoIngressoDto[];
}

export interface IngressoAssentoDto {
  id: string;
  assentoId: string;
  assentoIdentificacao: string;
  assentoTipo: TipoAssento;
  ingressoDependenteId: string | null;
  status: StatusIngresso;
}

export interface IngressoDependenteDto {
  id: string;
  dependenteId: number;
  dependenteNome: string;
  grauParentesco: string | null;
}

export interface IngressoDto {
  id: string;
  eventoId: string;
  eventoTitulo: string;
  /** ISO 8601 */
  eventoInicio: string;
  /** ISO 8601 */
  eventoFim: string;
  espectadorId: number;
  titularNome: string;
  titularCpf: string;
  titularCpfMascarado?: string;
  numero: string;
  status: StatusIngresso;
  /** ISO 8601 */
  emitidoEm: string;
  /** ISO 8601 */
  canceladoEm: string | null;
  motivoCancelamento: string | null;
  viasImpressas: number;
  ingressoOrigemId: string | null;
  assentos: IngressoAssentoDto[];
  dependentes: IngressoDependenteDto[];
  assentosIdentificacao: string[];
  dependentesNomes: string[];
  version: number;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601 */
  updatedAt: string;
}

export interface ReimprimirIngressoDto {
  motivo: MotivoReimpressao;
  version: number;
}

export interface CancelarIngressoDto {
  motivo: string;
  version: number;
}

export interface TrocarAssentoDto {
  assentos: AssentoDoIngressoDto[];
  version: number;
}

export interface ComprovanteAssentoDto {
  identificacao: string;
  dependenteNome: string | null;
}

export interface ComprovanteIngressoDto {
  numero: string;
  titularNome: string;
  titularCpfMascarado: string;
  eventoTitulo: string;
  /** ISO 8601 */
  eventoInicio: string;
  assentos: ComprovanteAssentoDto[];
  dependentes: string[];
  viasImpressas: number;
  /** ISO 8601 */
  emitidoEm: string;
  substituiViaAnterior: boolean;
  status: StatusIngresso;
}

/**
 * Mascara o CPF mantendo apenas os três últimos dígitos, como exige o
 * RF004.06. A função é idempotente e aceita CPF formatado ou já mascarado.
 */
export function mascararCpfUltimos3(cpf: string | null | undefined): string {
  const digitos = String(cpf ?? "").replace(/\D/g, "");
  if (digitos.length === 0) {
    return "********";
  }
  return `${"*".repeat(8)}${digitos.slice(-3)}`;
}

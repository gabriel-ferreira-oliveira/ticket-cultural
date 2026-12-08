export const TIPOS_ASSENTO = ["SIMPLES", "DUPLO", "CADEIRANTE"] as const;
export type TipoAssento = (typeof TIPOS_ASSENTO)[number];

export const MOTIVOS_BLOQUEIO = ["MANUTENCAO", "RESERVA"] as const;
export type MotivoBloqueio = (typeof MOTIVOS_BLOQUEIO)[number];

export const ABRANGENCIAS_BLOQUEIO = ["TODOS", "EVENTO"] as const;
export type AbrangenciaBloqueio = (typeof ABRANGENCIAS_BLOQUEIO)[number];

export const SITUACOES_NO_EVENTO = [
  "DISPONIVEL",
  "OCUPADO",
  "BLOQUEADO_MANUTENCAO",
  "BLOQUEADO_RESERVA",
] as const;
export type SituacaoNoEvento = (typeof SITUACOES_NO_EVENTO)[number];

export const SETORES_ASSENTO = [
  "ESQUERDO",
  "CENTRAL",
  "DIREITO",
  "IMPRENSA",
] as const;
export type SetorAssento = (typeof SETORES_ASSENTO)[number];

export const ASSENTO_ROLES = {
  create: "assentos:create",
  read: "assentos:read",
  mapRead: "assentos:consultar-mapa",
  update: "assentos:update",
  blockCreate: "bloqueios:create",
  blockRead: "bloqueios:read",
  blockUpdate: "bloqueios:update",
  blockUnlock: "bloqueios:unlock",
} as const;

export interface CriarAssentoDto {
  identificacao: string;
  tipo: TipoAssento;
  preferencial?: boolean;
}

export interface AlterarAssentoDto {
  identificacao?: string;
  tipo?: TipoAssento;
  preferencial?: boolean;
  version: number;
}

export interface PreviaSequenciaDto {
  prefixo: string;
  inicio: number;
  fim: number;
  tipo: TipoAssento;
  preferencial?: boolean;
}

export type CriarAssentosEmSequenciaDto = PreviaSequenciaDto;

export interface FiltroAssentosDto {
  identificacao?: string;
  tipo?: TipoAssento;
  situacao?: SituacaoNoEvento;
  eventoId?: string;
  page?: number;
  limit?: number;
}

export interface AssentoDto {
  id: string;
  fila: string;
  numero: number;
  identificacao: string;
  tipo: TipoAssento;
  preferencial: boolean;
  situacao?: SituacaoNoEvento;
  version: number;
  createdAt: string;
  updatedAt: string;
  ultimoUsuarioId: number | null;
}

export interface AssentoDetalheDto extends AssentoDto {
  temIngresso: boolean;
  temIngressoFuturo: boolean;
}

export interface FiltroBloqueiosDto {
  eventoId?: string;
  assentoId?: string;
  ativo?: boolean;
  page?: number;
  limit?: number;
}

export interface AssentoPrevistoDto {
  identificacao: string;
  fila: string;
  numero: number;
  tipo: TipoAssento;
  preferencial: boolean;
}

export interface PreviaSequenciaResposta {
  assentos: AssentoPrevistoDto[];
  conflitos: string[];
  quantidade: number;
}

export interface CriarBloqueioDto {
  assentoIds: string[];
  motivo: MotivoBloqueio;
  abrangencia: AbrangenciaBloqueio;
  eventoId?: string | null;
  observacao?: string | null;
}

export interface AlterarBloqueioDto {
  motivo?: MotivoBloqueio;
  abrangencia?: AbrangenciaBloqueio;
  eventoId?: string | null;
  observacao?: string | null;
  version: number;
}

export interface DesbloquearAssentosDto {
  bloqueioIds: string[];
}

export interface BloqueioDto {
  id: string;
  assentoId: string;
  eventoId: string | null;
  motivo: MotivoBloqueio;
  abrangencia: AbrangenciaBloqueio;
  observacao: string | null;
  usuarioId: number;
  bloqueadoEm: string;
  desbloqueadoEm: string | null;
  usuarioDesbloqueioId: number | null;
  version: number;
}

export interface MapaAssentoDto {
  assentoId: string;
  fila: string;
  numero: number;
  identificacao: string;
  tipo: TipoAssento;
  preferencial: boolean;
  situacao: SituacaoNoEvento;
  bloqueioId?: string | null;
}

export interface MapaDoEventoDto {
  eventoId: string;
  assentos: MapaAssentoDto[];
}

export interface LayoutAssentoDto {
  fila: string;
  numero: number;
  tipo: TipoAssento;
  preferencial: boolean;
  setor: SetorAssento;
  x: number | null;
  y: number | null;
  rotacao: number;
  exibirNoMapa: boolean;
}

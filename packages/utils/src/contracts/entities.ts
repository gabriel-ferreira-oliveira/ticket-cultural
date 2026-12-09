export interface PerfilDto {
  id: string;
  nome: string;
  ativo: boolean;
  roles: string[];
  sistema: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
  ultimoUsuarioId: string | null;
}

export interface UserDto {
  id: string;
  email: string;
  nome: string;
  ativo: boolean;
  perfis: PerfilDto[];
  version: number;
  createdAt: string;
  updatedAt: string;
  ultimoUsuarioId: string | null;
}

export interface UserRolesResponse {
  roles: string[];
}

export interface EventoOrganizadorResumoDto {
  id: string;
  nome: string;
  sigla?: string | null;
}

export interface EventoDto {
  id: string;
  id_organizador?: string;
  organizador?: EventoOrganizadorResumoDto | null;
  titulo: string;
  descricao: string;
  antecedencia_emissao_hora: number;
  tempo_tolerancia: number;
  status: string;
  data_horario_inicio: string;
  data_horario_fim: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  ultimoUsuarioId: number | null;
}

export interface EventoCriacaoDto {
  id_organizador: string;
  titulo: string;
  descricao: string;
  antecedencia_emissao_hora: number;
  tempo_tolerancia: number;
  data_horario_inicio: string;
  data_horario_fim: string;
}

export interface EventoAtualizacaoDto extends Partial<EventoCriacaoDto> {
  status?: string;
  version: number;
}


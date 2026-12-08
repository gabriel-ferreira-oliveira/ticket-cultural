export interface OrganizadorDto {
  id: string;
  nome: string;
  sigla: string;
  contato: string;
  email: string;
  ativo: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  ultimoUsuarioId: number | null;
}

export interface OrganizadorCriacaoDto {
  nome: string;
  sigla: string;
  contato: string;
  email: string;
}

export interface OrganizadorAtualizacaoDto
  extends Partial<OrganizadorCriacaoDto> {
  version: number;
}


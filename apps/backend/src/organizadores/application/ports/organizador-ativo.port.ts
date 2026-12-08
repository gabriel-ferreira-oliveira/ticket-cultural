export interface OrganizadorAtivoPort {
  estaAtivo(id: string): Promise<boolean>;
}

export const ORGANIZADOR_ATIVO_PORT = Symbol('ORGANIZADOR_ATIVO_PORT');

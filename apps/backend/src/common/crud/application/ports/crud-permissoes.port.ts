export interface CrudPermissoesPort {
  obterRoles(usuarioId: string): Promise<ReadonlySet<string>>;
}

export const CRUD_PERMISSOES_PORT = Symbol('CRUD_PERMISSOES_PORT');

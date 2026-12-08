export interface PermissoesUsuarioPort {
  obterRolesEfetivas(usuarioId: number): Promise<ReadonlySet<string>>;
}

export const PERMISSOES_USUARIO_PORT = Symbol('PERMISSOES_USUARIO_PORT');

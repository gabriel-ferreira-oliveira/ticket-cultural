export interface PermissoesUsuarioPort {
  obterRolesEfetivas(usuarioId: string): Promise<ReadonlySet<string>>;
}

export const PERMISSOES_USUARIO_PORT = Symbol('PERMISSOES_USUARIO_PORT');

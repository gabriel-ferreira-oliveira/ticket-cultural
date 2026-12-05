export interface CachePermissoesUsuarioPort {
  invalidarUsuario(usuarioId: number): void;
}

export const CACHE_PERMISSOES_USUARIO_PORT = Symbol(
  'CACHE_PERMISSOES_USUARIO_PORT',
);

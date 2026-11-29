import { UsuarioRecuperacao } from '../../domain/usuario-recuperacao';

export interface UsuarioAdministrativoPort {
  buscarPorId(id: string): Promise<UsuarioRecuperacao>;
}

export const USUARIO_ADMINISTRATIVO_PORT = Symbol(
  'USUARIO_ADMINISTRATIVO_PORT',
);

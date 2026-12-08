import { UsuarioAutenticado } from '../../domain/usuario-autenticavel';

export interface GeradorTokenPort {
  gerar(usuario: UsuarioAutenticado): Promise<string>;
}

export const GERADOR_TOKEN_PORT = Symbol('GERADOR_TOKEN_PORT');

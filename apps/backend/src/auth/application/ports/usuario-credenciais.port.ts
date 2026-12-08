import { UsuarioComSenha } from '../../domain/usuario-autenticavel';

export interface UsuarioCredenciaisPort {
  buscarPorEmailComSenha(email: string): Promise<UsuarioComSenha | null>;
}

export const USUARIO_CREDENCIAIS_PORT = Symbol('USUARIO_CREDENCIAIS_PORT');

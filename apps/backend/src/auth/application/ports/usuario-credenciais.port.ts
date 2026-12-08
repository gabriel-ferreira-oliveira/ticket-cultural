import { UsuarioComSenha } from '../../domain/usuario-autenticavel';

export interface ResultadoFalhaLogin {
  tentativas: number;
  bloqueadoAte: Date | null;
}

export interface UsuarioCredenciaisPort {
  buscarPorEmailComSenha(email: string): Promise<UsuarioComSenha | null>;
  registrarFalhaLogin(email: string): Promise<ResultadoFalhaLogin | null>;
  limparFalhasLogin(usuarioId: number): Promise<void>;
}

export const USUARIO_CREDENCIAIS_PORT = Symbol('USUARIO_CREDENCIAIS_PORT');

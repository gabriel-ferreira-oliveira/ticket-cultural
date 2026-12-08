import { UsuarioRecuperacao } from '../../domain/usuario-recuperacao';

export interface UsuarioRecuperacaoComSenha extends UsuarioRecuperacao {
  senhaHash: string;
}

export interface UsuarioRecuperacaoPort {
  buscarPorEmail(email: string): Promise<UsuarioRecuperacao | null>;
  buscarPorEmailComSenha(
    email: string,
  ): Promise<UsuarioRecuperacaoComSenha | null>;
  atualizarSenha(id: number, senhaHash: string): Promise<void>;
}

export const USUARIO_RECUPERACAO_PORT = Symbol('USUARIO_RECUPERACAO_PORT');

import { UsuarioRecuperacao } from '../../domain/usuario-recuperacao';

export interface UsuarioRecuperacaoPort {
  buscarPorEmail(email: string): Promise<UsuarioRecuperacao | null>;
  atualizarSenha(id: number, senhaHash: string): Promise<void>;
}

export const USUARIO_RECUPERACAO_PORT = Symbol('USUARIO_RECUPERACAO_PORT');

import { UsuarioAtivado } from '../../domain/usuario-ativado';

export interface AtivacaoUsuarioPort {
  ativar(id: string, atorId: string | null): Promise<UsuarioAtivado>;
}

export const ATIVACAO_USUARIO_PORT = Symbol('ATIVACAO_USUARIO_PORT');

import { UsuarioAtivado } from '../../domain/usuario-ativado';
import { AtivacaoUsuarioPort } from '../ports/ativacao-usuario.port';

export class AtivarUsuario {
  constructor(private readonly ativacao: AtivacaoUsuarioPort) {}

  executar(id: string, atorId: number | null): Promise<UsuarioAtivado> {
    return this.ativacao.ativar(id, atorId);
  }
}

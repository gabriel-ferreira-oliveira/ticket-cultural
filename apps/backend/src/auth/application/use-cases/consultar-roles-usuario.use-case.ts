import { PermissoesUsuarioPort } from '../ports/permissoes-usuario.port';

export class ConsultarRolesUsuario {
  constructor(private readonly permissoes: PermissoesUsuarioPort) {}

  async executar(usuarioId: number): Promise<{ roles: string[] }> {
    const roles = await this.permissoes.obterRolesEfetivas(usuarioId);
    return { roles: Array.from(roles).sort() };
  }
}

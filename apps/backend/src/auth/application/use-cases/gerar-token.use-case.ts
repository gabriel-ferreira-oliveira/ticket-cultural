import { UsuarioAutenticado } from '../../domain/usuario-autenticavel';
import { GeradorTokenPort } from '../ports/gerador-token.port';

export class GerarToken {
  constructor(private readonly geradorToken: GeradorTokenPort) {}

  async executar(
    usuario: UsuarioAutenticado,
  ): Promise<{ access_token: string }> {
    return {
      access_token: await this.geradorToken.gerar(usuario),
    };
  }
}

import { Injectable } from '@nestjs/common';
import { GerarToken } from './application/use-cases/gerar-token.use-case';
import { ValidarCredenciais } from './application/use-cases/validar-credenciais.use-case';
import { UsuarioAutenticado } from './domain/usuario-autenticavel';
import { mapearErroDeAutenticacao } from './infrastructure/mappers/auth-error.mapper';

/**
 * Fachada temporária do módulo de autenticação. Mantém os métodos usados
 * pelo controller e pela `LocalStrategy` enquanto o restante do fluxo é
 * migrado para casos de uso.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly validarCredenciais: ValidarCredenciais,
    private readonly gerarToken: GerarToken,
  ) {}

  async validateUser(
    email: string,
    senha: string,
  ): Promise<UsuarioAutenticado | null> {
    try {
      return await this.validarCredenciais.executar(email, senha);
    } catch (erro) {
      throw mapearErroDeAutenticacao(erro);
    }
  }

  async login(usuario: UsuarioAutenticado): Promise<{ access_token: string }> {
    return this.gerarToken.executar(usuario);
  }
}

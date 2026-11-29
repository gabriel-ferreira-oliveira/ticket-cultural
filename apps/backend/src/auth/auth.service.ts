import { Injectable } from '@nestjs/common';
import { GerarToken } from './application/use-cases/gerar-token.use-case';
import { RedefinirSenha } from './application/use-cases/redefinir-senha.use-case';
import { SolicitarRecuperacaoSenha } from './application/use-cases/solicitar-recuperacao-senha.use-case';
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
    private readonly solicitarRecuperacaoSenha: SolicitarRecuperacaoSenha,
    private readonly redefinirSenhaUseCase: RedefinirSenha,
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

  async solicitarRecuperacao(email: string): Promise<{ message: string }> {
    return this.solicitarRecuperacaoSenha.executar(email);
  }

  async redefinirSenha(
    token: string,
    novaSenha: string,
  ): Promise<{ message: string }> {
    try {
      return await this.redefinirSenhaUseCase.executar(token, novaSenha);
    } catch (erro) {
      throw mapearErroDeAutenticacao(erro);
    }
  }
}

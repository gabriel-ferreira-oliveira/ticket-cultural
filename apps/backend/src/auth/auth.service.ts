import { Injectable } from '@nestjs/common';
import { CadastrarUsuario } from './application/use-cases/cadastrar-usuario.use-case';
import { ConsultarRolesUsuario } from './application/use-cases/consultar-roles-usuario.use-case';
import { GerarToken } from './application/use-cases/gerar-token.use-case';
import { RedefinirSenha } from './application/use-cases/redefinir-senha.use-case';
import { SolicitarRecuperacaoSenha } from './application/use-cases/solicitar-recuperacao-senha.use-case';
import { ValidarCredenciais } from './application/use-cases/validar-credenciais.use-case';
import { NovoUsuario, UsuarioCadastrado } from './domain/usuario-cadastro';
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
    private readonly cadastrarUsuario: CadastrarUsuario,
    private readonly consultarRolesUsuario: ConsultarRolesUsuario,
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

  async registrar(dados: NovoUsuario): Promise<UsuarioCadastrado> {
    return this.cadastrarUsuario.executar(dados);
  }

  async obterRoles(usuarioId: string): Promise<{ roles: string[] }> {
    return this.consultarRolesUsuario.executar(usuarioId);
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

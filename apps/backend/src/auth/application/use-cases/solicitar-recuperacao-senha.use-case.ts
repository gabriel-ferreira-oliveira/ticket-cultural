import { EmailRecuperacaoPort } from '../ports/email-recuperacao.port';
import { TokenRecuperacaoPort } from '../ports/token-recuperacao.port';
import { UsuarioRecuperacaoPort } from '../ports/usuario-recuperacao.port';

export const MENSAGEM_RECUPERACAO_GENERICA =
  'Se o e-mail existir, um link de recuperação será enviado.';

export class SolicitarRecuperacaoSenha {
  constructor(
    private readonly usuarios: UsuarioRecuperacaoPort,
    private readonly tokens: TokenRecuperacaoPort,
    private readonly email: EmailRecuperacaoPort,
  ) {}

  async executar(email: string): Promise<{ message: string }> {
    const usuario = await this.usuarios.buscarPorEmail(email);
    if (!usuario) {
      return { message: MENSAGEM_RECUPERACAO_GENERICA };
    }

    const token = this.tokens.generateToken(email);
    const resultado = await this.email.enviar(email, token);
    if (!resultado.enviado) {
      this.tokens.deleteToken(token);
      throw resultado.erro;
    }

    return { message: MENSAGEM_RECUPERACAO_GENERICA };
  }
}

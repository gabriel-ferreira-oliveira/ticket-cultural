import { EmailRecuperacaoPort } from '../ports/email-recuperacao.port';
import { TokenRecuperacaoPort } from '../ports/token-recuperacao.port';
import { UsuarioAdministrativoPort } from '../ports/usuario-administrativo.port';

export const MENSAGEM_RECUPERACAO_ADMINISTRATIVA =
  'E-mail de recuperação de senha enviado com sucesso.';

export class SolicitarRecuperacaoSenhaAdministrativa {
  constructor(
    private readonly usuarios: UsuarioAdministrativoPort,
    private readonly tokens: TokenRecuperacaoPort,
    private readonly email: EmailRecuperacaoPort,
  ) {}

  async executar(usuarioId: number): Promise<{ message: string }> {
    const usuario = await this.usuarios.buscarPorId(usuarioId);
    const token = this.tokens.generateToken(usuario.email);
    const resultado = await this.email.enviar(usuario.email, token);
    if (!resultado.enviado) {
      throw resultado.erro;
    }

    return { message: MENSAGEM_RECUPERACAO_ADMINISTRATIVA };
  }
}

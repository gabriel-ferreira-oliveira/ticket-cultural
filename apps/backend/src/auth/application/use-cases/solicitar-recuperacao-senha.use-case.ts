import * as crypto from 'crypto';
import { EmailRecuperacaoPort } from '../ports/email-recuperacao.port';
import { GeradorHashSenhaPort } from '../ports/gerador-hash-senha.port';
import { RecuperacaoSenhaPort } from '../ports/recuperacao-senha.port';
import { UsuarioRecuperacaoPort } from '../ports/usuario-recuperacao.port';

export const MENSAGEM_RECUPERACAO_GENERICA =
  'Código enviado para o e-mail caso seja cadastrado.';

const VALIDADE_CODIGO_MS = 5 * 60 * 1000;

export class SolicitarRecuperacaoSenha {
  constructor(
    private readonly usuarios: UsuarioRecuperacaoPort,
    private readonly recuperacao: RecuperacaoSenhaPort,
    private readonly email: EmailRecuperacaoPort,
    private readonly geradorHash: GeradorHashSenhaPort,
  ) {}

  async executar(email: string): Promise<{ message: string }> {
    const usuario = await this.usuarios.buscarPorEmail(email);
    if (!usuario) {
      return { message: MENSAGEM_RECUPERACAO_GENERICA };
    }

    const codigo = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
    const codigoHash = await this.geradorHash.gerar(codigo);
    const expiraEm = new Date(Date.now() + VALIDADE_CODIGO_MS);

    await this.recuperacao.invalidarAtivos(usuario.id);
    await this.recuperacao.criar(usuario.id, codigoHash, expiraEm);

    const resultado = await this.email.enviar(email, codigo);
    if (!resultado.enviado) {
      await this.recuperacao.invalidarAtivos(usuario.id);
      throw resultado.erro;
    }

    return { message: MENSAGEM_RECUPERACAO_GENERICA };
  }
}

import { TokenRecuperacaoInvalidoError } from '../../domain/errors/token-recuperacao-invalido.error';
import { GeradorHashSenhaPort } from '../ports/gerador-hash-senha.port';
import { TokenRecuperacaoPort } from '../ports/token-recuperacao.port';
import { UsuarioRecuperacaoPort } from '../ports/usuario-recuperacao.port';

export const MENSAGEM_SENHA_REDEFINIDA = 'Senha redefinida com sucesso.';

export class RedefinirSenha {
  constructor(
    private readonly tokens: TokenRecuperacaoPort,
    private readonly usuarios: UsuarioRecuperacaoPort,
    private readonly geradorHash: GeradorHashSenhaPort,
  ) {}

  async executar(
    token: string,
    novaSenha: string,
  ): Promise<{ message: string }> {
    const email = this.tokens.validateToken(token);
    if (!email) {
      throw new TokenRecuperacaoInvalidoError();
    }

    const usuario = await this.usuarios.buscarPorEmail(email);
    if (usuario) {
      const senhaHash = await this.geradorHash.gerar(novaSenha);
      await this.usuarios.atualizarSenha(usuario.id, senhaHash);
      this.tokens.deleteToken(token);
    }

    return { message: MENSAGEM_SENHA_REDEFINIDA };
  }
}

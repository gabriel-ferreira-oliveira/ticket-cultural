import { avaliarSenhaForte } from '../../../common/domain/validators/senha.validator';
import { NovaSenhaIgualSenhaAnteriorError } from '../../domain/errors/nova-senha-igual-senha-anterior.error';
import { SenhaFracaError } from '../../domain/errors/senha-fraca.error';
import { SenhasNaoCoincidemError } from '../../domain/errors/senhas-nao-coincidem.error';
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
    confirmarNovaSenha?: string,
  ): Promise<{ message: string }> {
    if (
      confirmarNovaSenha !== undefined &&
      novaSenha !== confirmarNovaSenha
    ) {
      throw new SenhasNaoCoincidemError();
    }

    const avaliacao = avaliarSenhaForte(novaSenha);
    if (!avaliacao.valida) {
      throw new SenhaFracaError(avaliacao.faltantes);
    }

    const email = this.tokens.validateToken(token);
    if (!email) {
      throw new TokenRecuperacaoInvalidoError();
    }

    const usuario = await this.usuarios.buscarPorEmailComSenha(email);

    if (usuario) {
      if (
        usuario.senhaHash &&
        (await this.geradorHash.comparar(novaSenha, usuario.senhaHash))
      ) {
        throw new NovaSenhaIgualSenhaAnteriorError();
      }

      const senhaHash = await this.geradorHash.gerar(novaSenha);
      await this.usuarios.atualizarSenha(usuario.id, senhaHash);
      this.tokens.deleteToken(token);
    }

    return { message: MENSAGEM_SENHA_REDEFINIDA };
  }
}

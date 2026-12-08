import { avaliarSenhaForte } from '../../../common/domain/validators/senha.validator';
import { NovaSenhaIgualSenhaAnteriorError } from '../../domain/errors/nova-senha-igual-senha-anterior.error';
import { SenhaFracaError } from '../../domain/errors/senha-fraca.error';
import { SenhasNaoCoincidemError } from '../../domain/errors/senhas-nao-coincidem.error';
import { TrocaSenhaInicialNaoPendenteError } from '../../domain/errors/troca-senha-inicial-nao-pendente.error';
import { UsuarioNaoEncontradoError } from '../../domain/errors/usuario-nao-encontrado.error';
import { GeradorHashSenhaPort } from '../ports/gerador-hash-senha.port';
import { TrocaSenhaPrimeiroAcessoPort } from '../ports/troca-senha-primeiro-acesso.port';

export const MENSAGEM_SENHA_TROCADA = 'Nova senha cadastrada com sucesso!';

export class TrocarSenhaPrimeiroAcesso {
  constructor(
    private readonly usuarios: TrocaSenhaPrimeiroAcessoPort,
    private readonly geradorHash: GeradorHashSenhaPort,
  ) {}

  async executar(
    usuarioId: number,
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

    const usuario = await this.usuarios.buscaParaTrocaInicial(usuarioId);

    if (!usuario) throw new UsuarioNaoEncontradoError();

    if (!usuario.exigeTrocaSenha) {
      throw new TrocaSenhaInicialNaoPendenteError();
    }

    if (await this.geradorHash.comparar(novaSenha, usuario.senhaHash)) {
      throw new NovaSenhaIgualSenhaAnteriorError();
    }

    const senhaHash = await this.geradorHash.gerar(novaSenha);
    const concluida = await this.usuarios.trocarSenhaPrimeiroAcesso(
      usuarioId,
      senhaHash,
    );

    if (!concluida) {
      throw new TrocaSenhaInicialNaoPendenteError();
    }

    return { message: MENSAGEM_SENHA_TROCADA };
  }
}

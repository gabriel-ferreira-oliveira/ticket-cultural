import { avaliarSenhaForte } from '../../../common/domain/validators/senha.validator';
import { NovaSenhaIgualSenhaAnteriorError } from '../../domain/errors/nova-senha-igual-senha-anterior.error';
import { SenhaFracaError } from '../../domain/errors/senha-fraca.error';
import { SenhasNaoCoincidemError } from '../../domain/errors/senhas-nao-coincidem.error';
import { GeradorHashSenhaPort } from '../ports/gerador-hash-senha.port';
import { RecuperacaoSenhaPort } from '../ports/recuperacao-senha.port';
import { UsuarioRecuperacaoPort } from '../ports/usuario-recuperacao.port';
import { ValidarCodigoRecuperacao } from './validar-codigo-recuperacao.use-case';

export const MENSAGEM_SENHA_REDEFINIDA = 'Senha redefinida com sucesso.';

export class RedefinirSenha {
  constructor(
    private readonly recuperacao: RecuperacaoSenhaPort,
    private readonly usuarios: UsuarioRecuperacaoPort,
    private readonly validarCodigo: ValidarCodigoRecuperacao,
    private readonly geradorHash: GeradorHashSenhaPort,
  ) {}

  async executar(
    email: string,
    codigo: string,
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

    const { usuario, codigo: registro } = await this.validarCodigo.executar(
      email,
      codigo,
    );

    if (await this.geradorHash.comparar(novaSenha, usuario.senhaHash)) {
      throw new NovaSenhaIgualSenhaAnteriorError();
    }

    const senhaHash = await this.geradorHash.gerar(novaSenha);
    await this.usuarios.atualizarSenha(usuario.id, senhaHash);
    await this.recuperacao.marcarUsado(registro.id);
    await this.recuperacao.invalidarAtivos(usuario.id);

    return { message: MENSAGEM_SENHA_REDEFINIDA };
  }
}

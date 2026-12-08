import { CodigoRecuperacaoExpiradoError } from '../../domain/errors/codigo-recuperacao-expirado.error';
import { CodigoRecuperacaoInvalidoError } from '../../domain/errors/codigo-recuperacao-invalido.error';
import { CodigoRecuperacaoTentativasExcedidasError } from '../../domain/errors/codigo-recuperacao-tentativas-excedidas.error';
import { GeradorHashSenhaPort } from '../ports/gerador-hash-senha.port';
import {
  CodigoRecuperacao,
  RecuperacaoSenhaPort,
} from '../ports/recuperacao-senha.port';
import {
  UsuarioRecuperacaoComSenha,
  UsuarioRecuperacaoPort,
} from '../ports/usuario-recuperacao.port';

const MAX_TENTATIVAS = 5;

export interface CodigoValidado {
  usuario: UsuarioRecuperacaoComSenha;
  codigo: CodigoRecuperacao;
}

export class ValidarCodigoRecuperacao {
  constructor(
    private readonly usuarios: UsuarioRecuperacaoPort,
    private readonly recuperacao: RecuperacaoSenhaPort,
    private readonly geradorHash: GeradorHashSenhaPort,
  ) {}

  async executar(email: string, codigo: string): Promise<CodigoValidado> {
    const usuario = await this.usuarios.buscarPorEmailComSenha(email);
    if (!usuario) {
      throw new CodigoRecuperacaoInvalidoError();
    }

    const registro = await this.recuperacao.buscarAtivo(usuario.id);
    if (!registro) {
      throw new CodigoRecuperacaoInvalidoError();
    }

    if (registro.expiraEm.getTime() <= Date.now()) {
      throw new CodigoRecuperacaoExpiradoError();
    }

    if (registro.tentativas >= MAX_TENTATIVAS) {
      throw new CodigoRecuperacaoTentativasExcedidasError();
    }

    const confere = await this.geradorHash.comparar(
      codigo,
      registro.codigoHash,
    );

    if (!confere) {
      const tentativas = await this.recuperacao.incrementarTentativas(
        registro.id,
      );
      if (tentativas >= MAX_TENTATIVAS) {
        throw new CodigoRecuperacaoTentativasExcedidasError();
      }
      throw new CodigoRecuperacaoInvalidoError();
    }

    return { usuario, codigo: registro };
  }
}

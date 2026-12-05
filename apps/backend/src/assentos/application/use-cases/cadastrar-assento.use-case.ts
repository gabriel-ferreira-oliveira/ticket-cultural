import { CriarAssentoDto } from '@repo/utils';
import { AssentoJaCadastradoError } from '../../domain/errors/assento-ja-cadastrado.error';
import { IdentificacaoAssento } from '../../domain/identificacao-assento';
import {
  AssentoRegistro,
  AssentoRepositorioPort,
} from '../ports/assento-repositorio.port';
import { AuditoriaPort } from '../../../common/audit/application/ports/auditoria.port';

export class CadastrarAssento {
  constructor(
    private readonly assentos: AssentoRepositorioPort,
    private readonly auditoria: AuditoriaPort,
  ) {}

  async executar(
    dto: CriarAssentoDto,
    usuarioId: string | null,
  ): Promise<AssentoRegistro> {
    const identificacao = IdentificacaoAssento.criar(dto.identificacao);
    const existente = await this.assentos.buscarPorIdentificacao(
      identificacao.fila,
      identificacao.numero,
    );

    if (existente) {
      throw new AssentoJaCadastradoError(identificacao.valor);
    }

    const criado = await this.assentos.criar({
      fila: identificacao.fila,
      numero: identificacao.numero,
      tipo: dto.tipo,
      preferencial: dto.preferencial ?? false,
      ultimoUsuarioId: usuarioId,
    });

    await this.auditoria.registrar({
      usuarioId,
      acao: 'CRIAR',
      recurso: 'assento',
      recursoId: criado.id,
      valoresNovos: this.valores(criado),
    });

    return criado;
  }

  private valores(assento: AssentoRegistro): Record<string, unknown> {
    return {
      fila: assento.fila,
      numero: assento.numero,
      tipo: assento.tipo,
      preferencial: assento.preferencial,
    };
  }
}

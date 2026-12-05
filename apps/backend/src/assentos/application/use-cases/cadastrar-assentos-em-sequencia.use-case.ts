import { CriarAssentosEmSequenciaDto } from '@repo/utils';
import { SequenciaComConflitosError } from '../../domain/errors/sequencia-com-conflitos.error';
import {
  AssentoRegistro,
  AssentoRepositorioPort,
} from '../ports/assento-repositorio.port';
import { AuditoriaPort } from '../../../common/audit/application/ports/auditoria.port';
import { PrevisualizarSequencia } from './previsualizar-sequencia.use-case';

export class CadastrarAssentosEmSequencia {
  constructor(
    private readonly assentos: AssentoRepositorioPort,
    private readonly previsualizar: PrevisualizarSequencia,
    private readonly auditoria: AuditoriaPort,
  ) {}

  async executar(
    dto: CriarAssentosEmSequenciaDto,
    usuarioId: string | null,
  ): Promise<AssentoRegistro[]> {
    const previa = await this.previsualizar.executar(dto);

    if (previa.conflitos.length > 0) {
      throw new SequenciaComConflitosError(previa.conflitos);
    }

    const criados = await this.assentos.criarEmLote(
      previa.assentos.map((assento) => ({
        fila: assento.fila,
        numero: assento.numero,
        tipo: assento.tipo,
        preferencial: assento.preferencial,
        ultimoUsuarioId: usuarioId,
      })),
    );

    for (const assento of criados) {
      await this.auditoria.registrar({
        usuarioId,
        acao: 'CRIAR',
        recurso: 'assento',
        recursoId: assento.id,
        valoresNovos: {
          fila: assento.fila,
          numero: assento.numero,
          tipo: assento.tipo,
          preferencial: assento.preferencial,
        },
      });
    }

    return criados;
  }
}

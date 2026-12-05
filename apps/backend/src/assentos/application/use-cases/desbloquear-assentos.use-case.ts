import type { DesbloquearAssentosDto } from '@repo/utils';
import { BloqueioForaDaJanelaError } from '../../domain/errors/bloqueio-fora-da-janela.error';
import { BloqueioNaoEncontradoError } from '../../domain/errors/bloqueio-nao-encontrado.error';
import { BloqueioVersaoConflitanteError } from '../../domain/errors/bloqueio-versao-conflitante.error';
import { AuditoriaPort } from '../../../common/audit/application/ports/auditoria.port';
import {
  BloqueioAssentoRepositorioPort,
  BloqueioRegistro,
} from '../ports/bloqueio-assento-repositorio.port';
import { EventoConsultaPort } from '../ports/evento-consulta.port';
import { RelogioPort } from '../ports/relogio.port';

export class DesbloquearAssentos {
  constructor(
    private readonly bloqueios: BloqueioAssentoRepositorioPort,
    private readonly eventos: EventoConsultaPort,
    private readonly relogio: RelogioPort,
    private readonly auditoria: AuditoriaPort,
  ) {}

  async executar(
    dto: DesbloquearAssentosDto,
    usuarioId: string,
  ): Promise<BloqueioRegistro[]> {
    const ids = Array.from(new Set(dto.bloqueioIds));
    const desbloqueados: BloqueioRegistro[] = [];

    for (const id of ids) {
      const bloqueio = await this.bloqueios.buscarPorId(id);
      if (!bloqueio || bloqueio.desbloqueadoEm) {
        throw new BloqueioNaoEncontradoError();
      }

      if (bloqueio.eventoId) {
        const evento = await this.eventos.buscarEvento(bloqueio.eventoId);
        if (!evento || evento.inicio <= this.relogio.agora()) {
          throw new BloqueioForaDaJanelaError();
        }
      }

      const atualizado = await this.bloqueios.desbloquear(
        id,
        usuarioId,
        this.relogio.agora(),
      );
      if (!atualizado) {
        throw new BloqueioVersaoConflitanteError();
      }

      await this.auditoria.registrar({
        usuarioId,
        acao: 'DESBLOQUEAR',
        recurso: 'bloqueio',
        recursoId: atualizado.id,
        valoresAnteriores: {
          desbloqueadoEm: null,
          usuarioDesbloqueioId: null,
        },
        valoresNovos: {
          desbloqueadoEm: atualizado.desbloqueadoEm,
          usuarioDesbloqueioId: atualizado.usuarioDesbloqueioId,
        },
      });

      desbloqueados.push(atualizado);
    }

    return desbloqueados;
  }
}

import type { AlterarBloqueioDto } from '@repo/utils';
import { BloqueioComIngressoError } from '../../domain/errors/bloqueio-com-ingresso.error';
import { BloqueioEscopoInvalidoError } from '../../domain/errors/bloqueio-escopo-invalido.error';
import { BloqueioJaExisteError } from '../../domain/errors/bloqueio-ja-existe.error';
import { BloqueioNaoEncontradoError } from '../../domain/errors/bloqueio-nao-encontrado.error';
import { BloqueioVersaoConflitanteError } from '../../domain/errors/bloqueio-versao-conflitante.error';
import { EventoInvalidoError } from '../../domain/errors/evento-invalido.error';
import { AuditoriaPort } from '../../../common/audit/application/ports/auditoria.port';
import {
  BloqueioAssentoRepositorioPort,
  BloqueioRegistro,
} from '../ports/bloqueio-assento-repositorio.port';
import { EventoConsultaPort } from '../ports/evento-consulta.port';
import { IngressoConsultaPort } from '../ports/ingresso-consulta.port';
import { RelogioPort } from '../ports/relogio.port';

export class EditarBloqueio {
  constructor(
    private readonly bloqueios: BloqueioAssentoRepositorioPort,
    private readonly eventos: EventoConsultaPort,
    private readonly ingressos: IngressoConsultaPort,
    private readonly relogio: RelogioPort,
    private readonly auditoria: AuditoriaPort,
  ) {}

  async executar(
    id: string,
    dto: AlterarBloqueioDto,
    usuarioId: string,
  ): Promise<BloqueioRegistro> {
    const existente = await this.bloqueios.buscarPorId(id);
    if (!existente || existente.desbloqueadoEm) {
      throw new BloqueioNaoEncontradoError();
    }
    if (dto.version !== existente.version) {
      throw new BloqueioVersaoConflitanteError();
    }

    const motivo = dto.motivo ?? existente.motivo;
    const abrangencia = dto.abrangencia ?? existente.abrangencia;
    const eventoId =
      abrangencia === 'TODOS'
        ? null
        : dto.eventoId !== undefined
          ? dto.eventoId
          : existente.eventoId;
    const observacao =
      dto.observacao !== undefined ? dto.observacao : existente.observacao;

    if (abrangencia === 'EVENTO' && !eventoId) {
      throw new BloqueioEscopoInvalidoError('Selecione o evento do bloqueio');
    }
    if (abrangencia === 'TODOS' && motivo === 'RESERVA') {
      throw new BloqueioEscopoInvalidoError(
        'Bloqueio por reserva exige um evento específico',
      );
    }

    if (eventoId) {
      const evento = await this.eventos.buscarEvento(eventoId);
      if (!evento || evento.inicio <= this.relogio.agora()) {
        throw new EventoInvalidoError();
      }
    }

    const comIngresso =
      await this.ingressos.buscarAssentosComIngressoValidoNoEscopo(
        [existente.assentoId],
        eventoId,
      );
    if (comIngresso.size > 0) {
      throw new BloqueioComIngressoError(Array.from(comIngresso));
    }

    const ativos = await this.bloqueios.listarAtivosPorAssentoIds([
      existente.assentoId,
    ]);
    const conflito = ativos.find(
      (bloqueio) =>
        bloqueio.id !== id &&
        (bloqueio.eventoId === null ||
          eventoId === null ||
          bloqueio.eventoId === eventoId),
    );
    if (conflito) {
      throw new BloqueioJaExisteError([existente.assentoId]);
    }

    const atualizado = await this.bloqueios.atualizar(id, {
      motivo,
      abrangencia,
      eventoId,
      observacao,
      version: dto.version,
    });
    if (!atualizado) {
      throw new BloqueioVersaoConflitanteError();
    }

    await this.auditoria.registrar({
      usuarioId,
      acao: 'ALTERAR',
      recurso: 'bloqueio',
      recursoId: atualizado.id,
      valoresAnteriores: this.valores(existente),
      valoresNovos: this.valores(atualizado),
    });

    return atualizado;
  }

  private valores(bloqueio: BloqueioRegistro): Record<string, unknown> {
    return {
      motivo: bloqueio.motivo,
      abrangencia: bloqueio.abrangencia,
      eventoId: bloqueio.eventoId,
      observacao: bloqueio.observacao,
    };
  }
}

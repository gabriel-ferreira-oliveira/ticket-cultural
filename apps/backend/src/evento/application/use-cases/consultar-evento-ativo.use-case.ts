import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';
import type { Evento } from '../../entities/evento.entity';
import { obterIntervaloDoDia } from '../../utils/evento.find.same-day.event';
import {
  calcularJanelaDeEmissao,
  eventoElegivelParaEmissao,
  eventoTemAberturaFutura,
} from '../../domain/evento-elegibilidade.util';
import type { EventoAtivoPort } from '../ports/evento-ativo.port';

export interface ResultadoEventoAtivo {
  eventoAtivo: {
    evento: Evento;
    encerraEm: Date;
  } | null;
  proximoEvento: {
    evento: Evento;
    aberturaEm: Date;
  } | null;
}

export class ConsultarEventoAtivoUseCase {
  constructor(private readonly eventoAtivoPort: EventoAtivoPort) {}

  async executar(instante: Date = new Date()): Promise<ResultadoEventoAtivo> {
    const eventosAtivos = (
      await this.eventoAtivoPort.listarEventosComJanelaAberta(instante)
    ).filter((evento) => eventoElegivelParaEmissao(evento, instante));

    if (eventosAtivos.length > 1) {
      throw new BusinessException(
        'Há mais de um evento com janela de emissão aberta. A operação precisa de revisão.',
        'EVENTOS_ATIVOS_SOBREPOSTOS',
        HttpStatus.CONFLICT,
      );
    }

    const eventoAtivo = eventosAtivos[0] ?? null;
    if (eventoAtivo) {
      const janela = calcularJanelaDeEmissao(eventoAtivo);
      return {
        eventoAtivo: {
          evento: eventoAtivo,
          encerraEm: janela.encerraEm,
        },
        proximoEvento: null,
      };
    }

    const { inicio, fim } = obterIntervaloDoDia(instante);
    const eventosDoDia = await this.eventoAtivoPort.listarEventosDoDia(
      inicio,
      fim,
      instante,
    );
    const proximoEvento = eventosDoDia
      .filter((evento) =>
        eventoTemAberturaFutura(evento, instante, inicio, fim),
      )
      .sort(
        (a, b) =>
          calcularJanelaDeEmissao(a).abreEm.getTime() -
          calcularJanelaDeEmissao(b).abreEm.getTime(),
      )[0];

    return {
      eventoAtivo: null,
      proximoEvento: proximoEvento
        ? {
            evento: proximoEvento,
            aberturaEm: calcularJanelaDeEmissao(proximoEvento).abreEm,
          }
        : null,
    };
  }
}

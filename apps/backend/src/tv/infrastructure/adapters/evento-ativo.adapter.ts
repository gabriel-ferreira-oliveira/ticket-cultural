import { Injectable } from '@nestjs/common';
import type { EventoAtivoTvDto } from '@repo/utils';
import { ConsultarEventoAtivoUseCase } from '../../../evento/application/use-cases/consultar-evento-ativo.use-case';
import type { EventoAtivoPort } from '../../application/ports/evento-ativo.port';

@Injectable()
export class EventoAtivoAdapter implements EventoAtivoPort {
  constructor(
    private readonly consultarEventoAtivo: ConsultarEventoAtivoUseCase,
  ) {}

  async buscar(): Promise<EventoAtivoTvDto | null> {
    const resultado = await this.consultarEventoAtivo.executar();
    const evento = resultado.eventoAtivo?.evento ?? null;
    if (!evento) {
      return null;
    }

    return {
      id: evento.id,
      titulo: evento.titulo,
      descricao: evento.descricao,
      inicio: evento.data_horario_inicio.toISOString(),
      fim: evento.data_horario_fim.toISOString(),
      sala: 'Teatro Municipal',
      demo: false,
    };
  }
}

import { Inject, Injectable } from '@nestjs/common';
import {
  EVENTO_REPOSITORIO_PORT,
  type EventoPort as EventoDominioPort,
} from '../../../evento/application/ports/evento.port';
import type { Evento } from '../../../evento/entities/evento.entity';
import type {
  EventoConsultaPort,
  EventoResumo,
} from '../../application/ports/evento-consulta.port';

@Injectable()
export class EventoConsultaAdapter implements EventoConsultaPort {
  constructor(
    @Inject(EVENTO_REPOSITORIO_PORT)
    private readonly eventos: EventoDominioPort,
  ) {}

  async buscarEvento(id: string): Promise<EventoResumo | null> {
    const evento = await this.eventos.buscar(id);
    if (!evento || this.indisponivel(evento)) {
      return null;
    }

    return { id: evento.id, inicio: evento.data_horario_inicio };
  }

  async listarEventosFuturos(): Promise<EventoResumo[]> {
    const agora = Date.now();
    const eventos = await this.eventos.listar();

    return eventos
      .filter(
        (evento) =>
          evento.data_horario_inicio.getTime() > agora &&
          !this.indisponivel(evento),
      )
      .sort(
        (a, b) =>
          a.data_horario_inicio.getTime() - b.data_horario_inicio.getTime(),
      )
      .map((evento) => ({
        id: evento.id,
        inicio: evento.data_horario_inicio,
      }));
  }

  private indisponivel(evento: Evento): boolean {
    const status = evento.status
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
    return status === 'cancelado' || status === 'desabilitado';
  }
}

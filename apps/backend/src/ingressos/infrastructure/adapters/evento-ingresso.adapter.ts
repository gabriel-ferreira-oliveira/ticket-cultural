import { Inject, Injectable } from '@nestjs/common';
import type { StatusEvento } from '@repo/utils';
import {
  EVENTO_REPOSITORIO_PORT,
  type EventoPort as EventoDominioPort,
} from '../../../evento/application/ports/evento.port';
import {
  EVENTO_ATIVO_PORT,
  type EventoAtivoPort,
} from '../../../evento/application/ports/evento-ativo.port';
import type { Evento } from '../../../evento/entities/evento.entity';
import type {
  EventoPort,
  EventoResumo,
} from '../../application/ports/evento.port';

const STATUS_POR_ROTULO: Readonly<Record<string, StatusEvento>> = {
  'nao iniciado': 'NAO_INICIADO',
  'em andamento': 'EM_ANDAMENTO',
  concluido: 'CONCLUIDO',
  cancelado: 'CANCELADO',
  desabilitado: 'DESABILITADO',
};

@Injectable()
export class EventoIngressoAdapter implements EventoPort {
  constructor(
    @Inject(EVENTO_REPOSITORIO_PORT)
    private readonly eventos: EventoDominioPort,
    @Inject(EVENTO_ATIVO_PORT)
    private readonly eventosAtivos: EventoAtivoPort,
  ) {}

  async buscar(eventoId: string): Promise<EventoResumo | null> {
    const evento = await this.eventos.buscar(eventoId);
    return evento ? this.paraResumo(evento) : null;
  }

  async listarDisponiveis(agora: Date): Promise<EventoResumo[]> {
    const eventos =
      await this.eventosAtivos.listarEventosComJanelaAberta(agora, null);
    return eventos.map((evento) => this.paraResumo(evento));
  }

  private paraResumo(evento: Evento): EventoResumo {
    return {
      id: evento.id,
      titulo: evento.titulo,
      inicio: evento.data_horario_inicio,
      fim: evento.data_horario_fim,
      antecedenciaEmissaoHoras: evento.antecedencia_emissao_hora,
      toleranciaEmissaoMinutos: evento.tempo_tolerancia,
      status: this.status(evento.status),
    };
  }

  private status(status: string): StatusEvento {
    const normalizado = status
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
    return STATUS_POR_ROTULO[normalizado] ?? 'NAO_INICIADO';
  }
}

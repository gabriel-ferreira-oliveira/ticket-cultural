import { Injectable } from '@nestjs/common';
import { criarEventoDemo } from '../../../common/demo/evento-demo';
import {
  EventoPort,
  EventoResumo,
  StatusEvento,
} from '../../application/ports/evento.port';
import { ingressoDemoHabilitado } from '../demo/ingresso-demo.config';

const ANTECEDENCIA_HORAS = 24;
const TOLERANCIA_MINUTOS = 15;

@Injectable()
export class DemoEventoAdapter implements EventoPort {
  buscar(eventoId: string): Promise<EventoResumo | null> {
    if (!ingressoDemoHabilitado()) {
      return Promise.resolve(null);
    }

    const demo = criarEventoDemo();
    if (eventoId !== demo.id) {
      return Promise.resolve(null);
    }

    return Promise.resolve(this.paraResumo(demo));
  }

  listarDisponiveis(agora: Date): Promise<EventoResumo[]> {
    if (!ingressoDemoHabilitado()) {
      return Promise.resolve([]);
    }

    return Promise.resolve([this.paraResumo(criarEventoDemo(agora), agora)]);
  }

  private paraResumo(
    demo: ReturnType<typeof criarEventoDemo>,
    agora: Date = new Date(),
  ): EventoResumo {
    return {
      id: demo.id,
      titulo: demo.titulo,
      inicio: demo.inicio,
      fim: demo.fim,
      antecedenciaEmissaoHoras: ANTECEDENCIA_HORAS,
      toleranciaEmissaoMinutos: TOLERANCIA_MINUTOS,
      status: this.calcularStatus(demo.inicio, demo.fim, agora),
    };
  }

  private calcularStatus(inicio: Date, fim: Date, agora: Date): StatusEvento {
    if (agora.getTime() < inicio.getTime()) {
      return 'NAO_INICIADO';
    }
    if (agora.getTime() <= fim.getTime()) {
      return 'EM_ANDAMENTO';
    }
    return 'CONCLUIDO';
  }
}

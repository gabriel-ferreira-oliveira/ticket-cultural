import { Injectable } from '@nestjs/common';
import { criarEventoDemo } from '../../../common/demo/evento-demo';
import { tvDemoHabilitado } from '../../../tv/infrastructure/demo/tv-demo.config';
import {
  EventoConsultaPort,
  EventoResumo,
} from '../../application/ports/evento-consulta.port';

/**
 * Adaptador demo compartilhado do evento. Será substituído quando o módulo
 * real de Eventos chegar.
 */
@Injectable()
export class DemoEventoConsultaAdapter implements EventoConsultaPort {
  buscarEvento(id: string): Promise<EventoResumo | null> {
    if (!tvDemoHabilitado()) {
      return Promise.resolve(null);
    }

    const demo = criarEventoDemo();
    return Promise.resolve(
      id === demo.id ? { id: demo.id, inicio: demo.inicio } : null,
    );
  }

  listarEventosFuturos(): Promise<EventoResumo[]> {
    if (!tvDemoHabilitado()) {
      return Promise.resolve([]);
    }

    const demo = criarEventoDemo();
    return Promise.resolve(
      demo.fim.getTime() > Date.now()
        ? [{ id: demo.id, inicio: demo.inicio }]
        : [],
    );
  }
}

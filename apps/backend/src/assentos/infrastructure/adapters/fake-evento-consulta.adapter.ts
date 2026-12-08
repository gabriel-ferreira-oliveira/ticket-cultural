import { Injectable } from '@nestjs/common';
import {
  EventoConsultaPort,
  EventoResumo,
} from '../../application/ports/evento-consulta.port';

/**
 * Adaptador temporário até o módulo de Eventos existir.
 * Não cria eventos: qualquer consulta retorna ausência.
 */
@Injectable()
export class FakeEventoConsultaAdapter implements EventoConsultaPort {
  buscarEvento(): Promise<EventoResumo | null> {
    return Promise.resolve(null);
  }

  listarEventosFuturos(): Promise<EventoResumo[]> {
    return Promise.resolve([]);
  }
}

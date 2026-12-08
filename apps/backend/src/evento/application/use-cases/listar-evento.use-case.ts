import {
  EventoConsultaPaginada,
  EventoFilters,
  ResultadoListaEvento,
} from '../../utils/evento.filter.util';
import { EventoPort } from '../ports/evento.port';

export class ListarEventoUseCase {
  constructor(private readonly eventoRepo: EventoPort) {}

  async executar(filters: EventoFilters) {
    return this.eventoRepo.listar(filters);
  }

  async executarPaginado(
    consulta: EventoConsultaPaginada,
  ): Promise<ResultadoListaEvento> {
    return this.eventoRepo.listarPaginado(consulta);
  }
}
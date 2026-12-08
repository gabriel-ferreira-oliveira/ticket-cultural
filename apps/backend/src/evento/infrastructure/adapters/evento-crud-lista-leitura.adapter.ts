import { Injectable } from '@nestjs/common';
import {
  CrudListaLeituraPort,
  ResultadoListaCrud,
} from '../../../common/crud/application/ports/crud-lista-leitura.port';
import { ParsedQuery } from '../../../common/crud/crud-query';
import { ListarEventoUseCase } from '../../application/use-cases/listar-evento.use-case';
import { Evento } from '../../entities/evento.entity';

@Injectable()
export class EventoCrudListaLeituraAdapter
  implements CrudListaLeituraPort<Evento>
{
  constructor(private readonly listarEvento: ListarEventoUseCase) {}

  async listar(consulta: ParsedQuery): Promise<ResultadoListaCrud<Evento>> {
    return this.listarEvento.executarPaginado({
      page: consulta.page,
      limit: consulta.limit,
      sort: consulta.sort,
      filters: consulta.filters,
    });
  }
}

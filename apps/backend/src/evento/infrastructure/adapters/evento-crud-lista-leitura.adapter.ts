import { Injectable } from '@nestjs/common';
import {
  CrudListaLeituraPort,
  ResultadoListaCrud,
} from '../../../common/crud/application/ports/crud-lista-leitura.port';
import { ParsedQuery } from '../../../common/crud/crud-query';
import { ListarEventoUseCase } from '../../application/use-cases/listar-evento.use-case';
import { Evento } from '../../entities/evento.entity';
import { EventoFilters } from '../../utils/evento.filter.util';

@Injectable()
export class EventoCrudListaLeituraAdapter
  implements CrudListaLeituraPort<Evento>
{
  constructor(private readonly listarEvento: ListarEventoUseCase) {}

  async listar(consulta: ParsedQuery): Promise<ResultadoListaCrud<Evento>> {
    const filtros = this.converterFiltros(consulta);
    const eventos = await this.listarEvento.executar(filtros);
    const ordenados = this.aplicarOrdenacao(eventos, consulta.sort);
    const inicio = (consulta.page - 1) * consulta.limit;
    const items = ordenados.slice(inicio, inicio + consulta.limit);

    return { items, total: eventos.length };
  }

  private converterFiltros(consulta: ParsedQuery): EventoFilters {
    const filtros: EventoFilters = {};

    for (const filtro of consulta.filters) {
      if (filtro.field === 'organizadorId') {
        filtros.organizadorId = String(filtro.value);
        continue;
      }
      if (this.isEventoFilterField(filtro.field)) {
        Object.assign(filtros, {
          [filtro.field]: filtro.value,
        });
      }
    }

    return filtros;
  }

  private isEventoFilterField(
    field: string,
  ): field is
    | 'data_horario_inicio'
    | 'data_horario_fim'
    | 'titulo'
    | 'descricao'
    | 'antecedencia_emissao_hora'
    | 'tempo_tolerancia'
    | 'status' {
    return [
      'data_horario_inicio',
      'data_horario_fim',
      'titulo',
      'descricao',
      'antecedencia_emissao_hora',
      'tempo_tolerancia',
      'status',
    ].includes(field);
  }

  private aplicarOrdenacao(
    eventos: Evento[],
    sort: ParsedQuery['sort'],
  ): Evento[] {
    if (sort.length === 0) {
      return eventos;
    }

    return [...eventos].sort((left, right) => {
      for (const item of sort) {
        const leftValue = left[item.field as keyof Evento];
        const rightValue = right[item.field as keyof Evento];
        const comparison = this.compararValores(leftValue, rightValue);
        if (comparison !== 0) {
          return item.order === 'ASC' ? comparison : -comparison;
        }
      }
      return 0;
    });
  }

  private compararValores(left: unknown, right: unknown): number {
    if (left === right) return 0;
    if (left === null || left === undefined) return -1;
    if (right === null || right === undefined) return 1;

    const leftDate = left instanceof Date ? left.getTime() : null;
    const rightDate = right instanceof Date ? right.getTime() : null;
    if (leftDate !== null && rightDate !== null) {
      return leftDate - rightDate;
    }

    return String(left).localeCompare(String(right), 'pt-BR');
  }
}

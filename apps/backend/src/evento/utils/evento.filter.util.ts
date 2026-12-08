import { FilterOperator } from '@repo/utils';
import { Evento } from '../entities/evento.entity';

export type EventoFilters = {
  data_horario_inicio?: Date;
  data_horario_fim?: Date;
  titulo?: string;
  descricao?: string;
  antecedencia_emissao_hora?: number;
  tempo_tolerancia?: number;
  status?: string;
};

export interface EventoConsultaPaginada {
  page: number;
  limit: number;
  sort: Array<{ field: string; order: 'ASC' | 'DESC' }>;
  filters: Array<{
    field: string;
    operator: FilterOperator;
    value: unknown;
  }>;
}

export interface ResultadoListaEvento {
  items: Evento[];
  total: number;
}
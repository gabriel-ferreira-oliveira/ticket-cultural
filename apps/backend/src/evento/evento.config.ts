import { CrudConfig } from '../common/crud/crud.types';
import { Evento } from './entities/evento.entity'
import {
  CreateEventoDto
} from './dto/create-evento.dto';

import { UpdateEventoDto } from './dto/update-evento.dto'

export const eventoCrudConfig: CrudConfig<
  Evento,
  CreateEventoDto,
  UpdateEventoDto
> = {
  resource: 'eventos',
  entity: Evento,
  createDto: CreateEventoDto,
  updateDto: UpdateEventoDto,
  deleteMode: 'soft',
  relations: ['organizador'],
  filters: {
    id_organizador: {
      type: 'string',
      label: 'Organizador',
      controlType: 'select',
      defaultOperator: 'eq',
      operators: ['eq'],
      quickFilter: true,
      optionsEndpoint: '/organizadores/opcoes',
      optionsValueKey: 'id',
      optionsLabelKey: 'nome',
    },
    titulo: {
      type: 'string',
      label: 'Título',
      controlType: 'text',
      defaultOperator: 'like',
      quickFilter: true,
      placeholder: 'Buscar por título...',
      operators: ['eq', 'like'],
    },
    descricao: {
      type: 'string',
      label: 'Descrição',
      controlType: 'text',
      defaultOperator: 'like',
      quickFilter: true,
      placeholder: 'Buscar por descrição...',
      operators: ['eq', 'like'],
    },
    status: {
      type: 'string',
      label: 'Status',
      defaultOperator: 'eq',
      operators: ['eq'],
    },
    createdAt: {
      type: 'date',
      label: 'Criado em',
      controlType: 'date',
      defaultOperator: 'gte',
      quickFilter: false,
      operators: ['gte', 'lte', 'between'],
    },
    antecedencia_emissao_hora: {
      type: 'number',
      label: 'Tempo de Antecedência para Emissão (em horas)',
      quickFilter: true,
      operators: ['eq', 'gte', 'lte'],
    },
    tempo_tolerancia: {
      type: 'number',
      label: 'Tempo de Tolerância para emissão após início do evento',
      quickFilter: true,
      operators: ['eq', 'gte', 'lte']
    },
    data_horario_inicio: {
      type: 'date',
      label: 'Data e Hora de Início',
      quickFilter: false,
      operators: ['eq','gte','lte'],
    },
    data_horario_fim: {
      type: 'date',
      label: 'Data e Hora de Fim',
      quickFilter: false,
      operators: ['eq','gte','lte'],
    }
  },
  sortable: ['titulo', 'data_horario_inicio', 'createdAt'],
};

export const EVENTO_CRUD_CONFIG = eventoCrudConfig;

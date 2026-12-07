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
  relations: [],
  filters: {
    titulo: {
      type: 'string',
      label: 'Título',
      controlType: 'text',
      defaultOperator: 'like',
      quickFilter: true,
      placeholder: 'Buscar por nome...',
      operators: ['eq', 'like'],
    },
    descricao: {
      type: 'string',
      label: 'Descrição',
      controlType: 'text',
      defaultOperator: 'like',
      quickFilter: true,
      placeholder: 'Buscar por e-mail...',
      operators: ['eq', 'like'],
    },
    status: {
      type: 'string',
      label: 'Status',
      defaultOperator: 'eq',
      operators: ['eq'],
    },
    organizadorId: {
      type: 'string',
      label: 'Organizador',
      controlType: 'select',
      defaultOperator: 'eq',
      quickFilter: true,
      optionsEndpoint: '/organizador',
      optionsValueKey: 'id',
      optionsLabelKey: 'nome_organizador',
      relationField: 'perfis.id',
      operators: ['eq', 'in'],
    },
    createdAt: {
      type: 'date',
      label: 'Criado em',
      controlType: 'date',
      defaultOperator: 'gte',
      quickFilter: false,
      operators: ['gte', 'lte', 'between'],
    },
    deletedAt: {
      type: 'boolean',
      label: 'Deletado',
      controlType:'boolean',
      quickFilter:false,
      operators: ['eq'],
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

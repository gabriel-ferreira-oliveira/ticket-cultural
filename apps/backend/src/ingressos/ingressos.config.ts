import { CrudConfig } from '../common/crud/crud.types';
import { EmitirIngressoDto } from './dto/emitir-ingresso.dto';
import { AtualizarIngressoDto } from './dto/atualizar-ingresso.dto';
import { Ingresso } from './entities/ingresso.entity';

export type AtualizarIngressoDtoType = Partial<EmitirIngressoDto> & {
  version: number;
};

export const ingressoCrudConfig: CrudConfig<
  Ingresso,
  EmitirIngressoDto,
  AtualizarIngressoDtoType
> = {
  resource: 'ingressos',
  entity: Ingresso,
  createDto: EmitirIngressoDto,
  updateDto: AtualizarIngressoDto,
  deleteMode: 'soft',
  idType: 'integer',
  relations: ['assentos', 'dependentes'],
  relationInputFields: ['assentos'],
  filters: {
    numero: {
      type: 'string',
      label: 'Número',
      controlType: 'text',
      defaultOperator: 'like',
      quickFilter: true,
      placeholder: 'Buscar número...',
      operators: ['eq', 'like'],
    },
    eventoId: {
      type: 'string',
      label: 'Evento',
      controlType: 'select',
      optionsEndpoint: '/ingressos/eventos/disponiveis',
      optionsValueKey: 'id',
      optionsLabelKey: 'titulo',
      defaultOperator: 'eq',
      quickFilter: true,
      operators: ['eq'],
    },
    espectadorId: {
      type: 'number',
      label: 'Espectador',
      controlType: 'text',
      defaultOperator: 'eq',
      operators: ['eq'],
    },
    titularNome: {
      type: 'string',
      label: 'Titular',
      controlType: 'text',
      defaultOperator: 'like',
      quickFilter: true,
      placeholder: 'Buscar titular...',
      operators: ['like'],
    },
    titularCpf: {
      type: 'string',
      label: 'CPF',
      controlType: 'text',
      defaultOperator: 'like',
      placeholder: 'Buscar CPF...',
      operators: ['eq', 'like'],
    },
    status: {
      type: 'string',
      label: 'Status',
      controlType: 'select',
      defaultOperator: 'eq',
      quickFilter: true,
      options: [
        { label: 'Válido', value: 'VALIDO' },
        { label: 'Cancelado', value: 'CANCELADO' },
      ],
      operators: ['eq'],
    },
    emitidoEm: {
      type: 'date',
      label: 'Emitido em',
      controlType: 'date',
      defaultOperator: 'gte',
      operators: ['gte', 'lte', 'between'],
    },
  },
  sortable: ['numero', 'emitidoEm', 'titularNome', 'status', 'createdAt'],
};

export const INGRESSO_CRUD_CONFIG = ingressoCrudConfig;

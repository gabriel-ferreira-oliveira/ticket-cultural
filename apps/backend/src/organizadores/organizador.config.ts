import { CrudConfig } from '../common/crud/crud.types';
import { Organizador } from './organizador.entity';
import {
  CreateOrganizadorDto,
  UpdateOrganizadorDto,
} from './dto/organizador.dto';

export const organizadorCrudConfig: CrudConfig<
  Organizador,
  CreateOrganizadorDto,
  UpdateOrganizadorDto
> = {
  resource: 'organizadores',
  entity: Organizador,
  createDto: CreateOrganizadorDto,
  updateDto: UpdateOrganizadorDto,
  deleteMode: 'soft',
  idType: 'uuid',
  sortable: ['nome', 'sigla', 'email', 'ativo', 'createdAt'],
  filters: {
    nome: {
      type: 'string',
      label: 'Nome',
      controlType: 'text',
      defaultOperator: 'like',
      quickFilter: true,
      placeholder: 'Buscar por nome...',
      operators: ['eq', 'like'],
    },
    sigla: {
      type: 'string',
      label: 'Sigla',
      controlType: 'text',
      defaultOperator: 'like',
      quickFilter: true,
      placeholder: 'Buscar por sigla...',
      operators: ['eq', 'like'],
    },
    email: {
      type: 'string',
      label: 'E-mail',
      controlType: 'text',
      defaultOperator: 'like',
      quickFilter: true,
      placeholder: 'Buscar por e-mail...',
      operators: ['eq', 'like'],
    },
    ativo: {
      type: 'boolean',
      label: 'Status',
      controlType: 'boolean',
      defaultOperator: 'eq',
      operators: ['eq'],
      quickFilter: false,
    },
  },
};

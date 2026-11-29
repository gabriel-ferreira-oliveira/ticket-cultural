import { HttpStatus } from '@nestjs/common';
import {
  CrudFormSchemaDto,
  CrudResourceMetaDto,
  PageResult,
  SearchFilterConfigDto,
} from '@repo/utils';
import { BusinessException } from '../../../exceptions/business.exception';
import { BaseEntity } from '../../base.entity';
import { parseCrudQuery } from '../../crud-query';
import { AuthenticatedUser } from '../../crud.types';
import { getMaskedFields } from '../../masking/masked.decorator';
import { CrudLeituraPort } from '../ports/crud-leitura.port';
import { CrudListaConfig } from '../ports/crud-lista-config';
import { CrudListaLeituraPort } from '../ports/crud-lista-leitura.port';
import { CrudPermissoesPort } from '../ports/crud-permissoes.port';
import { CrudRegistroLeituraPort } from '../ports/crud-registro-leitura.port';
import { MascaraCrudPort } from '../ports/mascara-crud.port';

export class ConsultarCrud<E extends BaseEntity> implements CrudLeituraPort<E> {
  constructor(
    private readonly leitura: CrudLeituraPort<E>,
    private readonly registro: CrudRegistroLeituraPort<E>,
    private readonly lista: CrudListaLeituraPort<E>,
    private readonly permissoes: CrudPermissoesPort,
    private readonly mascara: MascaraCrudPort<E>,
    private readonly config: CrudListaConfig<E>,
  ) {}

  async findAll(
    rawQuery: Record<string, unknown>,
    user: AuthenticatedUser | null,
  ): Promise<PageResult<E>> {
    const roles = user
      ? await this.permissoes.obterRoles(user.id)
      : new Set<string>();
    const maskedFields = getMaskedFields(this.config.entity);
    const parsed = parseCrudQuery(rawQuery, this.config, roles, maskedFields);
    const { items, total } = await this.lista.listar(parsed);

    return {
      items: this.mascara.applyMany(items, roles),
      total,
      page: parsed.page,
      limit: parsed.limit,
    };
  }

  async findOne(id: string, user: AuthenticatedUser | null): Promise<E> {
    const roles = user
      ? await this.permissoes.obterRoles(user.id)
      : new Set<string>();

    const entity = await this.registro.buscarPorId(id);
    if (!entity || entity.deletedAt) {
      throw new BusinessException(
        'Registro não encontrado',
        'RESOURCE_NOT_FOUND',
        HttpStatus.NOT_FOUND,
      );
    }

    return this.mascara.apply(entity, roles);
  }

  getMeta(user: AuthenticatedUser | null): Promise<CrudResourceMetaDto> {
    return this.leitura.getMeta(user);
  }

  getFilterMeta(
    user: AuthenticatedUser | null,
  ): Promise<SearchFilterConfigDto> {
    return this.leitura.getFilterMeta(user);
  }

  getFormMeta(user: AuthenticatedUser | null): Promise<{
    createForm: CrudFormSchemaDto;
    updateForm: CrudFormSchemaDto;
  }> {
    return this.leitura.getFormMeta(user);
  }
}

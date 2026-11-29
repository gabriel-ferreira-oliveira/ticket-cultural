import {
  CrudFormSchemaDto,
  CrudResourceMetaDto,
  PageResult,
  SearchFilterConfigDto,
} from '@repo/utils';
import { BaseEntity } from '../../base.entity';
import { AuthenticatedUser } from '../../crud.types';
import { CrudLeituraPort } from '../ports/crud-leitura.port';

export class ConsultarCrud<E extends BaseEntity> implements CrudLeituraPort<E> {
  constructor(private readonly leitura: CrudLeituraPort<E>) {}

  findAll(
    rawQuery: Record<string, unknown>,
    user: AuthenticatedUser | null,
  ): Promise<PageResult<E>> {
    return this.leitura.findAll(rawQuery, user);
  }

  findOne(id: string, user: AuthenticatedUser | null): Promise<E> {
    return this.leitura.findOne(id, user);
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

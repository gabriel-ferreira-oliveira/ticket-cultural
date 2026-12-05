import {
  CrudFormSchemaDto,
  CrudResourceMetaDto,
  PageResult,
  SearchFilterConfigDto,
} from '@repo/utils';
import { BaseEntity } from '../../base.entity';
import { AuthenticatedUser } from '../../crud.types';

export interface CrudLeituraPort<E extends BaseEntity> {
  findAll(
    rawQuery: Record<string, unknown>,
    user: AuthenticatedUser | null,
  ): Promise<PageResult<E>>;
  findOne(id: string, user: AuthenticatedUser | null): Promise<E>;
  getMeta(user: AuthenticatedUser | null): Promise<CrudResourceMetaDto>;
  getFilterMeta(user: AuthenticatedUser | null): Promise<SearchFilterConfigDto>;
  getFormMeta(user: AuthenticatedUser | null): Promise<{
    createForm: CrudFormSchemaDto;
    updateForm: CrudFormSchemaDto;
  }>;
}

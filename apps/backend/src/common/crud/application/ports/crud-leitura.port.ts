import {
  CrudFormSchemaDto,
  CrudResourceMetaDto,
  PageResult,
  SearchFilterConfigDto,
} from '@repo/utils';
import { CrudEntity } from '../../base.entity';
import { AuthenticatedUser, CrudId } from '../../crud.types';

export interface CrudLeituraPort<E extends CrudEntity> {
  findAll(
    rawQuery: Record<string, unknown>,
    user: AuthenticatedUser | null,
  ): Promise<PageResult<E>>;
  findOne(id: CrudId, user: AuthenticatedUser | null): Promise<E>;
  getMeta(user: AuthenticatedUser | null): Promise<CrudResourceMetaDto>;
  getFilterMeta(user: AuthenticatedUser | null): Promise<SearchFilterConfigDto>;
  getFormMeta(user: AuthenticatedUser | null): Promise<{
    createForm: CrudFormSchemaDto;
    updateForm: CrudFormSchemaDto;
  }>;
}

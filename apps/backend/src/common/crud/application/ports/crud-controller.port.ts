import {
  CrudFormSchemaDto,
  CrudResourceMetaDto,
  PageResult,
  SearchFilterConfigDto,
} from '@repo/utils';
import { BaseEntity } from '../../base.entity';
import { AuthenticatedUser } from '../../crud.types';

export interface CrudControllerPort<
  E extends BaseEntity,
  C extends object,
  U extends { version: number },
> {
  create(dto: C, user: AuthenticatedUser | null): Promise<E>;
  findAll(
    rawQuery: Record<string, unknown>,
    user: AuthenticatedUser | null,
  ): Promise<PageResult<E>>;
  getMeta(user: AuthenticatedUser | null): Promise<CrudResourceMetaDto>;
  getFilterMeta(user: AuthenticatedUser | null): Promise<SearchFilterConfigDto>;
  getFormMeta(user: AuthenticatedUser | null): Promise<{
    createForm: CrudFormSchemaDto;
    updateForm: CrudFormSchemaDto;
  }>;
  findOne(id: string, user: AuthenticatedUser | null): Promise<E>;
  update(id: string, dto: U, user: AuthenticatedUser | null): Promise<E>;
  remove(
    id: string,
    version: number,
    user: AuthenticatedUser | null,
  ): Promise<void>;
}

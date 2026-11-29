import { BaseEntity } from '../../base.entity';
import { AuthenticatedUser } from '../../crud.types';

export const CRUD_ESCRITA_PORT = Symbol('CRUD_ESCRITA_PORT');

export interface CrudEscritaPort<
  E extends BaseEntity,
  C extends object,
  U extends { version: number },
> {
  create(dto: C, user: AuthenticatedUser | null): Promise<E>;
  update(id: string, dto: U, user: AuthenticatedUser | null): Promise<E>;
  remove(
    id: string,
    version: number,
    user: AuthenticatedUser | null,
  ): Promise<void>;
}

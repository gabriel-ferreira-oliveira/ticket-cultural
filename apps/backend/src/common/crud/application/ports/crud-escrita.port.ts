import { CrudEntity } from '../../base.entity';
import { AuthenticatedUser, CrudId } from '../../crud.types';

export const CRUD_ESCRITA_PORT = Symbol('CRUD_ESCRITA_PORT');

export interface CrudEscritaPort<
  E extends CrudEntity,
  C extends object,
  U extends { version: number },
> {
  create(dto: C, user: AuthenticatedUser | null): Promise<E>;
  update(id: CrudId, dto: U, user: AuthenticatedUser | null): Promise<E>;
  remove(
    id: CrudId,
    version: number,
    user: AuthenticatedUser | null,
  ): Promise<void>;
}

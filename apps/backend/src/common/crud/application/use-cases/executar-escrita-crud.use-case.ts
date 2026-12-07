import { CrudEntity } from '../../base.entity';
import { AuthenticatedUser, CrudId } from '../../crud.types';
import { CrudEscritaPort } from '../ports/crud-escrita.port';

export class ExecutarEscritaCrud<
  E extends CrudEntity,
  C extends object,
  U extends { version: number },
> implements CrudEscritaPort<E, C, U> {
  constructor(private readonly escrita: CrudEscritaPort<E, C, U>) {}

  create(dto: C, user: AuthenticatedUser | null): Promise<E> {
    return this.escrita.create(dto, user);
  }

  update(id: CrudId, dto: U, user: AuthenticatedUser | null): Promise<E> {
    return this.escrita.update(id, dto, user);
  }

  remove(
    id: CrudId,
    version: number,
    user: AuthenticatedUser | null,
  ): Promise<void> {
    return this.escrita.remove(id, version, user);
  }
}

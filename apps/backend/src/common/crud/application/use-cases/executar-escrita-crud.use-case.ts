import { BaseEntity } from '../../base.entity';
import { AuthenticatedUser } from '../../crud.types';
import { CrudEscritaPort } from '../ports/crud-escrita.port';

export class ExecutarEscritaCrud<
  E extends BaseEntity,
  C extends object,
  U extends { version: number },
> implements CrudEscritaPort<E, C, U> {
  constructor(private readonly escrita: CrudEscritaPort<E, C, U>) {}

  create(dto: C, user: AuthenticatedUser | null): Promise<E> {
    return this.escrita.create(dto, user);
  }

  update(id: string, dto: U, user: AuthenticatedUser | null): Promise<E> {
    return this.escrita.update(id, dto, user);
  }

  remove(
    id: string,
    version: number,
    user: AuthenticatedUser | null,
  ): Promise<void> {
    return this.escrita.remove(id, version, user);
  }
}

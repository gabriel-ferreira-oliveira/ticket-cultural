import { Injectable } from '@nestjs/common';
import { CrudEntity } from '../../base.entity';
import { CrudId } from '../../crud.types';
import { CrudRegistroLeituraPort } from '../../application/ports/crud-registro-leitura.port';
import type { Type } from '../../crud.types';
import { TransactionRunner } from '../../transaction-runner';

@Injectable()
export class TypeOrmCrudRegistroLeituraAdapter<
  E extends CrudEntity,
> implements CrudRegistroLeituraPort<E> {
  constructor(
    private readonly runner: TransactionRunner,
    private readonly entity: Type<E>,
    private readonly relations?: string[],
  ) {}

  buscarPorId(id: CrudId): Promise<E | null> {
    return this.runner.runExclusive((manager) =>
      manager.findOne(this.entity, {
        where: { id } as never,
        relations: this.relations,
      }),
    );
  }
}

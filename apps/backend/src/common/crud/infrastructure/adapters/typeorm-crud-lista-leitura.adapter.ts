import { Injectable } from '@nestjs/common';
import {
  CrudListaLeituraPort,
  ResultadoListaCrud,
} from '../../application/ports/crud-lista-leitura.port';
import { CrudEntity } from '../../base.entity';
import { applyToQueryBuilder, ParsedQuery } from '../../crud-query';
import type { Type } from '../../crud.types';
import { TransactionRunner } from '../../transaction-runner';

@Injectable()
export class TypeOrmCrudListaLeituraAdapter<
  E extends CrudEntity,
> implements CrudListaLeituraPort<E> {
  constructor(
    private readonly runner: TransactionRunner,
    private readonly entity: Type<E>,
    private readonly relations?: string[],
  ) {}

  listar(consulta: ParsedQuery): Promise<ResultadoListaCrud<E>> {
    return this.runner.runExclusive(async (manager) => {
      const repo = manager.getRepository(this.entity);
      const alias = 'entity';
      const qb = repo.createQueryBuilder(alias);

      if (this.relations) {
        const joinedAliases = new Set<string>();
        for (const rel of this.relations) {
          const parts = rel.split('.');
          let currentParentAlias = alias;
          let currentPath = '';

          for (const part of parts) {
            currentPath = currentPath ? `${currentPath}.${part}` : part;
            const joinAlias = currentPath.replace(/\./g, '_');

            if (!joinedAliases.has(currentPath)) {
              qb.leftJoinAndSelect(`${currentParentAlias}.${part}`, joinAlias);
              joinedAliases.add(currentPath);
            }
            currentParentAlias = joinAlias;
          }
        }
      }

      applyToQueryBuilder(qb, consulta, alias);

      const [items, total] = await qb.getManyAndCount();
      return { items, total };
    });
  }
}

import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

@Injectable()
export class TransactionRunner {
  private tail: Promise<unknown> = Promise.resolve();
  private readonly managerContext = new AsyncLocalStorage<EntityManager>();

  constructor(private readonly dataSource: DataSource) {}

  /** Returns the transaction manager active for the current async operation. */
  public getManager(): EntityManager {
    return this.managerContext.getStore() ?? this.dataSource.manager;
  }

  /** Wrap this function at the composition root to apply a transaction. */
  public wrapWithTransaction<TArgs extends unknown[], TResult>(
    operation: (...args: TArgs) => Promise<TResult>,
  ): (...args: TArgs) => Promise<TResult> {
    return (...args: TArgs) =>
      this.runInTransaction(() => operation(...args));
  }

  public async runInTransaction<T>(
    fn: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    const run = async (): Promise<T> => {
      return this.dataSource.transaction((manager) =>
        this.managerContext.run(manager, () => fn(manager)),
      );
    };

    const result = this.tail.then(run, run);
    this.tail = result.catch(() => {});
    return result;
  }

  public async runExclusive<T>(
    fn: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    const run = async (): Promise<T> => {
      return fn(this.dataSource.manager);
    };

    const result = this.tail.then(run, run);
    this.tail = result.catch(() => {});
    return result;
  }
}

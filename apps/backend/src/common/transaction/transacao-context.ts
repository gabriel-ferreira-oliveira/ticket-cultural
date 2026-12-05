import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { EntityManager } from 'typeorm';

@Injectable()
export class TransacaoContext {
  private readonly storage = new AsyncLocalStorage<EntityManager>();

  executar<T>(manager: EntityManager, fn: () => Promise<T>): Promise<T> {
    return this.storage.run(manager, fn);
  }

  atual(): EntityManager | undefined {
    return this.storage.getStore();
  }
}

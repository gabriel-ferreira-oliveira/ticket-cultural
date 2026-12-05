import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TransacaoContext } from './transacao-context';
import { TransacaoPort } from './transacao.port';

@Injectable()
export class TypeOrmTransacaoAdapter implements TransacaoPort {
  constructor(
    private readonly dataSource: DataSource,
    private readonly contexto: TransacaoContext,
  ) {}

  executar<T>(fn: () => Promise<T>): Promise<T> {
    return this.dataSource.transaction((manager) =>
      this.contexto.executar(manager, fn),
    );
  }
}

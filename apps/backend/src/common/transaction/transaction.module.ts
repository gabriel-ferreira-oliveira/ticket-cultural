import { Module } from '@nestjs/common';
import { TransacaoContext } from './transacao-context';
import { TRANSACAO_PORT } from './transacao.port';
import { TypeOrmTransacaoAdapter } from './typeorm-transacao.adapter';

@Module({
  providers: [
    TransacaoContext,
    {
      provide: TRANSACAO_PORT,
      useClass: TypeOrmTransacaoAdapter,
    },
  ],
  exports: [TransacaoContext, TRANSACAO_PORT],
})
export class TransactionModule {}

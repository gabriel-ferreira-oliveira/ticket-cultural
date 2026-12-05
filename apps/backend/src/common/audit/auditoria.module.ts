import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransactionModule } from '../transaction/transaction.module';
import { AUDITORIA_PORT } from './application/ports/auditoria.port';
import { LogAuditoria } from './entities/log-auditoria.entity';
import { TypeOrmAuditoriaAdapter } from './infrastructure/adapters/typeorm-auditoria.adapter';

@Module({
  imports: [TypeOrmModule.forFeature([LogAuditoria]), TransactionModule],
  providers: [
    {
      provide: AUDITORIA_PORT,
      useClass: TypeOrmAuditoriaAdapter,
    },
  ],
  exports: [AUDITORIA_PORT],
})
export class AuditoriaModule {}

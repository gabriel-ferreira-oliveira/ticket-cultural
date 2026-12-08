import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { INGRESSO_CONSULTA_PORT } from '../assentos/application/ports/ingresso-consulta.port';
import { TransactionModule } from '../common/transaction/transaction.module';
import { IngressoAssento } from './entities/ingresso-assento.entity';
import { TypeOrmIngressoConsultaAdapter } from './infrastructure/adapters/typeorm-ingresso-consulta.adapter';

@Module({
  imports: [
    TypeOrmModule.forFeature([IngressoAssento]),
    TransactionModule,
  ],
  providers: [
    {
      provide: INGRESSO_CONSULTA_PORT,
      useClass: TypeOrmIngressoConsultaAdapter,
    },
  ],
  exports: [INGRESSO_CONSULTA_PORT],
})
export class IngressosConsultaModule {}

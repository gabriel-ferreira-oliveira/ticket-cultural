import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssentosModule } from '../assentos/assentos.module';
import { AuditoriaModule } from '../common/audit/auditoria.module';
import { TransactionModule } from '../common/transaction/transaction.module';
import { DemoEspectadorStore } from './infrastructure/adapters/demo-espectador.store';
import { DemoEspectadorAdapter } from './infrastructure/adapters/demo-espectador.adapter';
import { DemoEventoAdapter } from './infrastructure/adapters/demo-evento.adapter';
import { PermissionsPerfilUsuarioAdapter } from './infrastructure/adapters/permissions-perfil-usuario.adapter';
import { PostgresNumeracaoIngressoAdapter } from './infrastructure/adapters/postgres-numeracao-ingresso.adapter';
import { SystemRelogioAdapter } from './infrastructure/adapters/system-relogio.adapter';
import { TypeOrmIngressoAssentoRepositorioAdapter } from './infrastructure/adapters/typeorm-ingresso-assento-repositorio.adapter';
import { TypeOrmIngressoDependenteRepositorioAdapter } from './infrastructure/adapters/typeorm-ingresso-dependente-repositorio.adapter';
import { TypeOrmIngressoRepositorioAdapter } from './infrastructure/adapters/typeorm-ingresso-repositorio.adapter';
import { DemoEspectadorController } from './infrastructure/http/demo/demo-espectador.controller';
import { DemoEventoController } from './infrastructure/http/demo/demo-evento.controller';
import { EmitirIngresso } from './application/use-cases/emitir-ingresso.use-case';
import { Ingresso } from './entities/ingresso.entity';
import { IngressoAssento } from './entities/ingresso-assento.entity';
import { IngressoDependente } from './entities/ingresso-dependente.entity';
import { EVENTO_PORT } from './application/ports/evento.port';
import { ESPECTADOR_PORT } from './application/ports/espectador.port';
import { NUMERACAO_INGRESSO_PORT } from './application/ports/numeracao-ingresso.port';
import { PERFIL_USUARIO_PORT } from './application/ports/perfil-usuario.port';
import { RELOGIO_PORT } from './application/ports/relogio.port';
import { INGRESSO_REPOSITORIO_PORT } from './application/ports/ingresso-repositorio.port';
import { INGRESSO_ASSENTO_REPOSITORIO_PORT } from './application/ports/ingresso-assento-repositorio.port';
import { INGRESSO_DEPENDENTE_REPOSITORIO_PORT } from './application/ports/ingresso-dependente-repositorio.port';

@Module({
  imports: [
    TypeOrmModule.forFeature([Ingresso, IngressoAssento, IngressoDependente]),
    AssentosModule,
    AuditoriaModule,
    TransactionModule,
  ],
  controllers: [DemoEventoController, DemoEspectadorController],
  providers: [
    DemoEspectadorStore,
    EmitirIngresso,
    {
      provide: EVENTO_PORT,
      useClass: DemoEventoAdapter,
    },
    {
      provide: ESPECTADOR_PORT,
      useClass: DemoEspectadorAdapter,
    },
    {
      provide: PERFIL_USUARIO_PORT,
      useClass: PermissionsPerfilUsuarioAdapter,
    },
    {
      provide: RELOGIO_PORT,
      useClass: SystemRelogioAdapter,
    },
    {
      provide: NUMERACAO_INGRESSO_PORT,
      useClass: PostgresNumeracaoIngressoAdapter,
    },
    {
      provide: INGRESSO_REPOSITORIO_PORT,
      useClass: TypeOrmIngressoRepositorioAdapter,
    },
    {
      provide: INGRESSO_ASSENTO_REPOSITORIO_PORT,
      useClass: TypeOrmIngressoAssentoRepositorioAdapter,
    },
    {
      provide: INGRESSO_DEPENDENTE_REPOSITORIO_PORT,
      useClass: TypeOrmIngressoDependenteRepositorioAdapter,
    },
  ],
})
export class IngressosModule {}

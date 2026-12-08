import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssentosModule } from '../assentos/assentos.module';
import { AuditoriaModule } from '../common/audit/auditoria.module';
import { TransactionModule } from '../common/transaction/transaction.module';
import { DependenteEntity } from '../espectadores/entities/dependente.entity';
import { EspectadorEntity } from '../espectadores/entities/espectador.entity';
import { TipoDeficienciaEntity } from '../espectadores/entities/tipo-deficiencia.entity';
import { EspectadoresModule } from '../espectadores/espectadores.module';
import { EspectadorIngressoAdapter } from './infrastructure/adapters/espectador-ingresso.adapter';
import { EspectadoresIngressoController } from './infrastructure/http/espectadores-ingresso.controller';
import { EventoIngressoAdapter } from './infrastructure/adapters/evento-ingresso.adapter';
import { PermissionsPerfilUsuarioAdapter } from './infrastructure/adapters/permissions-perfil-usuario.adapter';
import { PostgresNumeracaoIngressoAdapter } from './infrastructure/adapters/postgres-numeracao-ingresso.adapter';
import { SystemRelogioAdapter } from './infrastructure/adapters/system-relogio.adapter';
import { TypeOrmIngressoAssentoRepositorioAdapter } from './infrastructure/adapters/typeorm-ingresso-assento-repositorio.adapter';
import { TypeOrmIngressoDependenteRepositorioAdapter } from './infrastructure/adapters/typeorm-ingresso-dependente-repositorio.adapter';
import { TypeOrmIngressoRepositorioAdapter } from './infrastructure/adapters/typeorm-ingresso-repositorio.adapter';
import { IngressosController } from './ingressos.controller';
import { IngressosService } from './ingressos.service';
import { EmitirIngresso } from './application/use-cases/emitir-ingresso.use-case';
import { ObterComprovante } from './application/use-cases/obter-comprovante.use-case';
import { ReimprimirIngresso } from './application/use-cases/reimprimir-ingresso.use-case';
import { CancelarIngresso } from './application/use-cases/cancelar-ingresso.use-case';
import { TrocarAssento } from './application/use-cases/trocar-assento.use-case';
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
import { EventoModule } from '../evento/evento.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Ingresso,
      IngressoAssento,
      IngressoDependente,
      EspectadorEntity,
      DependenteEntity,
      TipoDeficienciaEntity,
    ]),
    AssentosModule,
    EventoModule,
    EspectadoresModule,
    AuditoriaModule,
    TransactionModule,
  ],
  controllers: [IngressosController, EspectadoresIngressoController],
  providers: [
    IngressosService,
    ObterComprovante,
    EmitirIngresso,
    ReimprimirIngresso,
    CancelarIngresso,
    TrocarAssento,
    {
      provide: EVENTO_PORT,
      useClass: EventoIngressoAdapter,
    },
    {
      provide: ESPECTADOR_PORT,
      useClass: EspectadorIngressoAdapter,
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

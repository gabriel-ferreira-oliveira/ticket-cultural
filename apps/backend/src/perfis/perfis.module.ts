import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Perfil } from './entities/perfil.entity';
import { Funcionalidade } from './entities/funcionalidade.entity';
import { FuncionalidadeAcao } from './entities/funcionalidade-acao.entity';
import { PerfisService } from './perfis.service';
import { PerfisController } from './perfis.controller';
import { RolesCatalogController } from './roles-catalog.controller';
import { RolesSyncService } from './roles-sync.service';
import {
  CATALOGO_ROLES_PORT,
  CatalogoRolesPort,
} from './application/ports/catalogo-roles.port';
import { ConsultarCatalogoRoles } from './application/use-cases/consultar-catalogo-roles.use-case';
import { SincronizarCatalogoRoles } from './application/use-cases/sincronizar-catalogo-roles.use-case';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';
import {
  SINCRONIZACAO_ROLES_PORT,
  SincronizacaoRolesPort,
} from './application/ports/sincronizacao-roles.port';
import { TypeOrmCatalogoRolesAdapter } from './infrastructure/adapters/typeorm-catalogo-roles.adapter';
import { RolesSyncServiceAdapter } from './infrastructure/adapters/roles-sync-service.adapter';

@Module({
  imports: [
    TypeOrmModule.forFeature([Perfil, Funcionalidade, FuncionalidadeAcao]),
  ],
  controllers: [PerfisController, RolesCatalogController],
  providers: [
    PerfisService,
    RolesSyncService,
    {
      provide: ExecutarEscritaCrud,
      useFactory: (service: PerfisService) => new ExecutarEscritaCrud(service),
      inject: [PerfisService],
    },
    {
      provide: ConsultarCrud,
      useFactory: (service: PerfisService) => new ConsultarCrud(service),
      inject: [PerfisService],
    },
    {
      provide: CATALOGO_ROLES_PORT,
      useClass: TypeOrmCatalogoRolesAdapter,
    },
    {
      provide: ConsultarCatalogoRoles,
      useFactory: (catalogo: CatalogoRolesPort) =>
        new ConsultarCatalogoRoles(catalogo),
      inject: [CATALOGO_ROLES_PORT],
    },
    {
      provide: SINCRONIZACAO_ROLES_PORT,
      useClass: RolesSyncServiceAdapter,
    },
    {
      provide: SincronizarCatalogoRoles,
      useFactory: (sincronizacao: SincronizacaoRolesPort) =>
        new SincronizarCatalogoRoles(sincronizacao),
      inject: [SINCRONIZACAO_ROLES_PORT],
    },
  ],
  exports: [PerfisService, RolesSyncService],
})
export class PerfisModule {}

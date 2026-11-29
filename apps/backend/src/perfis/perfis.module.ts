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
import { TypeOrmCatalogoRolesAdapter } from './infrastructure/adapters/typeorm-catalogo-roles.adapter';

@Module({
  imports: [
    TypeOrmModule.forFeature([Perfil, Funcionalidade, FuncionalidadeAcao]),
  ],
  controllers: [PerfisController, RolesCatalogController],
  providers: [
    PerfisService,
    RolesSyncService,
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
  ],
  exports: [PerfisService, RolesSyncService],
})
export class PerfisModule {}

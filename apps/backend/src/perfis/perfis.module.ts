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
  CRUD_PERMISSOES_PORT,
  CrudPermissoesPort,
} from '../common/crud/application/ports/crud-permissoes.port';
import {
  CRUD_REGISTRO_LEITURA_PORT,
  CrudRegistroLeituraPort,
} from '../common/crud/application/ports/crud-registro-leitura.port';
import {
  CRUD_LISTA_LEITURA_PORT,
  CrudListaLeituraPort,
} from '../common/crud/application/ports/crud-lista-leitura.port';
import {
  MASCARA_CRUD_PORT,
  MascaraCrudPort,
} from '../common/crud/application/ports/mascara-crud.port';
import { TypeOrmCrudRegistroLeituraAdapter } from '../common/crud/infrastructure/adapters/typeorm-crud-registro-leitura.adapter';
import { TypeOrmCrudListaLeituraAdapter } from '../common/crud/infrastructure/adapters/typeorm-crud-lista-leitura.adapter';
import { TransactionRunner } from '../common/crud/transaction-runner';
import { perfilCrudConfig } from './perfil.config';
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
      useFactory: (
        service: PerfisService,
        registro: CrudRegistroLeituraPort<Perfil>,
        lista: CrudListaLeituraPort<Perfil>,
        permissoes: CrudPermissoesPort,
        mascara: MascaraCrudPort<Perfil>,
      ) =>
        new ConsultarCrud(
          service,
          registro,
          lista,
          permissoes,
          mascara,
          perfilCrudConfig,
        ),
      inject: [
        PerfisService,
        CRUD_REGISTRO_LEITURA_PORT,
        CRUD_LISTA_LEITURA_PORT,
        CRUD_PERMISSOES_PORT,
        MASCARA_CRUD_PORT,
      ],
    },
    {
      provide: CRUD_REGISTRO_LEITURA_PORT,
      useFactory: (runner: TransactionRunner) =>
        new TypeOrmCrudRegistroLeituraAdapter(
          runner,
          Perfil,
          perfilCrudConfig.relations,
        ),
      inject: [TransactionRunner],
    },
    {
      provide: CRUD_LISTA_LEITURA_PORT,
      useFactory: (runner: TransactionRunner) =>
        new TypeOrmCrudListaLeituraAdapter(
          runner,
          Perfil,
          perfilCrudConfig.relations,
        ),
      inject: [TransactionRunner],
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

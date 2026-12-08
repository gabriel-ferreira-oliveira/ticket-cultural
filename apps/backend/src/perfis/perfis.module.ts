import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Perfil } from './entities/perfil.entity';
import { Funcionalidade } from './entities/funcionalidade.entity';
import { FuncionalidadeAcao } from './entities/funcionalidade-acao.entity';
import { PerfisService } from './perfis.service';
import { PerfisController } from './perfis.controller';
import { RolesCatalogController } from './roles-catalog.controller';
import {
  CATALOGO_ROLES_PORT,
  CatalogoRolesPort,
} from './application/ports/catalogo-roles.port';
import { ConsultarCatalogoRoles } from './application/use-cases/consultar-catalogo-roles.use-case';
import { SincronizarCatalogoRoles } from './application/use-cases/sincronizar-catalogo-roles.use-case';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';
import {
  CRUD_ESCRITA_PORT,
  CrudEscritaPort,
} from '../common/crud/application/ports/crud-escrita.port';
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
import { CreatePerfilDto, UpdatePerfilDto } from './dto/perfil.dto';
import {
  CACHE_PERMISSOES_PORT,
  CachePermissoesPort,
} from './application/ports/cache-permissoes.port';
import {
  REGISTRADOR_SINCRONIZACAO_PORT,
  RegistradorSincronizacaoPort,
} from './application/ports/registrador-sincronizacao.port';
import {
  SINCRONIZACAO_ROLES_TRANSACAO_PORT,
  SincronizacaoRolesTransacaoPort,
} from './application/ports/sincronizacao-roles-transacao.port';
import { TypeOrmCatalogoRolesAdapter } from './infrastructure/adapters/typeorm-catalogo-roles.adapter';
import { TypeOrmSincronizacaoRolesAdapter } from './infrastructure/adapters/typeorm-sincronizacao-roles.adapter';
import { PermissionsServiceCacheAdapter } from './infrastructure/adapters/permissions-service-cache.adapter';
import { NestRegistradorSincronizacaoAdapter } from './infrastructure/adapters/nest-registrador-sincronizacao.adapter';

@Module({
  imports: [
    TypeOrmModule.forFeature([Perfil, Funcionalidade, FuncionalidadeAcao]),
  ],
  controllers: [PerfisController, RolesCatalogController],
  providers: [
    PerfisService,
    {
      provide: CRUD_ESCRITA_PORT,
      useExisting: PerfisService,
    },
    {
      provide: ExecutarEscritaCrud,
      useFactory: (
        escrita: CrudEscritaPort<Perfil, CreatePerfilDto, UpdatePerfilDto>,
      ) => new ExecutarEscritaCrud(escrita),
      inject: [CRUD_ESCRITA_PORT],
    },
    {
      provide: ConsultarCrud,
      useFactory: (
        registro: CrudRegistroLeituraPort<Perfil>,
        lista: CrudListaLeituraPort<Perfil>,
        permissoes: CrudPermissoesPort,
        mascara: MascaraCrudPort<Perfil>,
      ) =>
        new ConsultarCrud(
          registro,
          lista,
          permissoes,
          mascara,
          perfilCrudConfig,
        ),
      inject: [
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
      provide: SINCRONIZACAO_ROLES_TRANSACAO_PORT,
      useClass: TypeOrmSincronizacaoRolesAdapter,
    },
    {
      provide: CACHE_PERMISSOES_PORT,
      useClass: PermissionsServiceCacheAdapter,
    },
    {
      provide: REGISTRADOR_SINCRONIZACAO_PORT,
      useClass: NestRegistradorSincronizacaoAdapter,
    },
    {
      provide: SincronizarCatalogoRoles,
      useFactory: (
        transacao: SincronizacaoRolesTransacaoPort,
        cache: CachePermissoesPort,
        registrador: RegistradorSincronizacaoPort,
      ) => new SincronizarCatalogoRoles(transacao, cache, registrador),
      inject: [
        SINCRONIZACAO_ROLES_TRANSACAO_PORT,
        CACHE_PERMISSOES_PORT,
        REGISTRADOR_SINCRONIZACAO_PORT,
      ],
    },
  ],
  exports: [PerfisService, SincronizarCatalogoRoles],
})
export class PerfisModule {}

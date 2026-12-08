import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organizador } from './organizador.entity';
import { OrganizadoresController } from './organizadores.controller';
import { organizadorCrudConfig } from './organizador.config';
import { CrudModule } from '../common/crud/crud.module';
import { CrudEscritaPort } from '../common/crud/application/ports/crud-escrita.port';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';
import { CRUD_ESCRITA_PORT } from '../common/crud/application/ports/crud-escrita.port';
import {
  CRUD_REGISTRO_LEITURA_PORT,
  CrudRegistroLeituraPort,
} from '../common/crud/application/ports/crud-registro-leitura.port';
import {
  CRUD_LISTA_LEITURA_PORT,
  CrudListaLeituraPort,
} from '../common/crud/application/ports/crud-lista-leitura.port';
import {
  CRUD_PERMISSOES_PORT,
  CrudPermissoesPort,
} from '../common/crud/application/ports/crud-permissoes.port';
import {
  MASCARA_CRUD_PORT,
  MascaraCrudPort,
} from '../common/crud/application/ports/mascara-crud.port';
import { TypeOrmCrudRegistroLeituraAdapter } from '../common/crud/infrastructure/adapters/typeorm-crud-registro-leitura.adapter';
import { TypeOrmCrudListaLeituraAdapter } from '../common/crud/infrastructure/adapters/typeorm-crud-lista-leitura.adapter';
import { TransactionRunner } from '../common/crud/transaction-runner';
import {
  ORGANIZADOR_REPOSITORIO_PORT,
  OrganizadorRepositorioPort,
} from './application/ports/organizador-repositorio.port';
import { ORGANIZADOR_ATIVO_PORT } from './application/ports/organizador-ativo.port';
import { TypeOrmOrganizadorRepositorioAdapter } from './infrastructure/typeorm-organizador-repositorio.adapter';
import { OrganizadoresService } from './organizadores.service';
import { CriarOrganizadorUseCase } from './application/use-cases/criar-organizador.use-case';
import { EditarOrganizadorUseCase } from './application/use-cases/editar-organizador.use-case';
import { ExcluirOrganizadorUseCase } from './application/use-cases/excluir-organizador.use-case';
import { ReativarOrganizadorUseCase } from './application/use-cases/reativar-organizador.use-case';
import { ListarOrganizadoresAtivosUseCase } from './application/use-cases/listar-organizadores-ativos.use-case';
import { VerificarOrganizadorAtivoUseCase } from './application/use-cases/verificar-organizador-ativo.use-case';
import {
  CreateOrganizadorDto,
  UpdateOrganizadorDto,
} from './dto/organizador.dto';
import { ListarOrganizadoresDesativadosUseCase } from './application/use-cases/listar-organizadores-desativados.use-case';

@Module({
  imports: [TypeOrmModule.forFeature([Organizador]), CrudModule],
  controllers: [OrganizadoresController],
  providers: [
    TypeOrmOrganizadorRepositorioAdapter,
    {
      provide: ORGANIZADOR_REPOSITORIO_PORT,
      useExisting: TypeOrmOrganizadorRepositorioAdapter,
    },
    {
      provide: ORGANIZADOR_ATIVO_PORT,
      useExisting: TypeOrmOrganizadorRepositorioAdapter,
    },
    {
      provide: CriarOrganizadorUseCase,
      useFactory: (repositorio: OrganizadorRepositorioPort) =>
        new CriarOrganizadorUseCase(repositorio),
      inject: [ORGANIZADOR_REPOSITORIO_PORT],
    },
    {
      provide: EditarOrganizadorUseCase,
      useFactory: (repositorio: OrganizadorRepositorioPort) =>
        new EditarOrganizadorUseCase(repositorio),
      inject: [ORGANIZADOR_REPOSITORIO_PORT],
    },
    {
      provide: ExcluirOrganizadorUseCase,
      useFactory: (repositorio: OrganizadorRepositorioPort) =>
        new ExcluirOrganizadorUseCase(repositorio),
      inject: [ORGANIZADOR_REPOSITORIO_PORT],
    },
    {
      provide: ReativarOrganizadorUseCase,
      useFactory: (repositorio: OrganizadorRepositorioPort) =>
        new ReativarOrganizadorUseCase(repositorio),
      inject: [ORGANIZADOR_REPOSITORIO_PORT],
    },
    {
      provide: ListarOrganizadoresAtivosUseCase,
      useFactory: (repositorio: OrganizadorRepositorioPort) =>
        new ListarOrganizadoresAtivosUseCase(repositorio),
      inject: [ORGANIZADOR_REPOSITORIO_PORT],
    },
    {
      provide: VerificarOrganizadorAtivoUseCase,
      useFactory: (repositorio: OrganizadorRepositorioPort) =>
        new VerificarOrganizadorAtivoUseCase(repositorio),
      inject: [ORGANIZADOR_REPOSITORIO_PORT],
    },
    {
      provide: ListarOrganizadoresDesativadosUseCase,
      useFactory: (repositorio: OrganizadorRepositorioPort) =>
        new ListarOrganizadoresDesativadosUseCase(repositorio),
      inject: [ORGANIZADOR_REPOSITORIO_PORT],
    },
    OrganizadoresService,
    {
      provide: CRUD_ESCRITA_PORT,
      useExisting: OrganizadoresService,
    },
    {
      provide: ExecutarEscritaCrud,
      useFactory: (
        escrita: CrudEscritaPort<
          Organizador,
          CreateOrganizadorDto,
          UpdateOrganizadorDto
        >,
      ) => new ExecutarEscritaCrud(escrita),
      inject: [CRUD_ESCRITA_PORT],
    },
    {
      provide: ConsultarCrud,
      useFactory: (
        registro: CrudRegistroLeituraPort<Organizador>,
        lista: CrudListaLeituraPort<Organizador>,
        permissoes: CrudPermissoesPort,
        mascara: MascaraCrudPort<Organizador>,
      ) =>
        new ConsultarCrud(
          registro,
          lista,
          permissoes,
          mascara,
          organizadorCrudConfig,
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
          Organizador,
          organizadorCrudConfig.relations,
        ),
      inject: [TransactionRunner],
    },
    {
      provide: CRUD_LISTA_LEITURA_PORT,
      useFactory: (runner: TransactionRunner) =>
        new TypeOrmCrudListaLeituraAdapter(
          runner,
          Organizador,
          organizadorCrudConfig.relations,
        ),
      inject: [TransactionRunner],
    },
  ],
  exports: [
    OrganizadoresService,
    ORGANIZADOR_REPOSITORIO_PORT,
    ORGANIZADOR_ATIVO_PORT,
    VerificarOrganizadorAtivoUseCase,
  ],
})
export class OrganizadoresModule {}

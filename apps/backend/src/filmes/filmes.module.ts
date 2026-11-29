import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Filme } from './entities/filme.entity';
import { FilmesService } from './filmes.service';
import { FilmesController } from './filmes.controller';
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
import { filmeCrudConfig } from './filme.config';

@Module({
  imports: [TypeOrmModule.forFeature([Filme])],
  controllers: [FilmesController],
  providers: [
    FilmesService,
    {
      provide: ExecutarEscritaCrud,
      useFactory: (service: FilmesService) => new ExecutarEscritaCrud(service),
      inject: [FilmesService],
    },
    {
      provide: ConsultarCrud,
      useFactory: (
        service: FilmesService,
        registro: CrudRegistroLeituraPort<Filme>,
        lista: CrudListaLeituraPort<Filme>,
        permissoes: CrudPermissoesPort,
        mascara: MascaraCrudPort<Filme>,
      ) =>
        new ConsultarCrud(
          service,
          registro,
          lista,
          permissoes,
          mascara,
          filmeCrudConfig,
        ),
      inject: [
        FilmesService,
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
          Filme,
          filmeCrudConfig.relations,
        ),
      inject: [TransactionRunner],
    },
    {
      provide: CRUD_LISTA_LEITURA_PORT,
      useFactory: (runner: TransactionRunner) =>
        new TypeOrmCrudListaLeituraAdapter(
          runner,
          Filme,
          filmeCrudConfig.relations,
        ),
      inject: [TransactionRunner],
    },
  ],
  exports: [FilmesService],
})
export class FilmesModule {}

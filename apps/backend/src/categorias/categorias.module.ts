import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Categoria } from './entities/categoria.entity';
import { CategoriasService } from './categorias.service';
import { CategoriasController } from './categorias.controller';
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
import { categoriaCrudConfig } from './categoria.config';
import { CreateCategoriaDto, UpdateCategoriaDto } from './dto/categoria.dto';

@Module({
  imports: [TypeOrmModule.forFeature([Categoria])],
  controllers: [CategoriasController],
  providers: [
    CategoriasService,
    {
      provide: CRUD_ESCRITA_PORT,
      useExisting: CategoriasService,
    },
    {
      provide: ExecutarEscritaCrud,
      useFactory: (
        escrita: CrudEscritaPort<
          Categoria,
          CreateCategoriaDto,
          UpdateCategoriaDto
        >,
      ) => new ExecutarEscritaCrud(escrita),
      inject: [CRUD_ESCRITA_PORT],
    },
    {
      provide: ConsultarCrud,
      useFactory: (
        registro: CrudRegistroLeituraPort<Categoria>,
        lista: CrudListaLeituraPort<Categoria>,
        permissoes: CrudPermissoesPort,
        mascara: MascaraCrudPort<Categoria>,
      ) =>
        new ConsultarCrud(
          registro,
          lista,
          permissoes,
          mascara,
          categoriaCrudConfig,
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
          Categoria,
          categoriaCrudConfig.relations,
        ),
      inject: [TransactionRunner],
    },
    {
      provide: CRUD_LISTA_LEITURA_PORT,
      useFactory: (runner: TransactionRunner) =>
        new TypeOrmCrudListaLeituraAdapter(
          runner,
          Categoria,
          categoriaCrudConfig.relations,
        ),
      inject: [TransactionRunner],
    },
  ],
  exports: [CategoriasService],
})
export class CategoriasModule {}

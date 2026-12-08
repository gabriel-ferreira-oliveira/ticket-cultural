import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditoriaModule } from '../auditoria/auditoria.module';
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
import { eventoCrudConfig } from './evento.config';
import { EventoController } from './evento.controller';
import { EventoAtivoController } from './evento-ativo.controller';
import { EventosService } from './eventos.service';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { Evento } from './entities/evento.entity';
import { EventoRepository } from './infrastructure/typeorm-evento-repositorio.adapter';
import {
  EventoPort,
  EVENTO_REPOSITORIO_PORT,
} from './application/ports/evento.port';
import {
  EVENTO_ATIVO_PORT,
  EventoAtivoPort,
} from './application/ports/evento-ativo.port';
import { ConsultarEventoAtivoUseCase } from './application/use-cases/consultar-evento-ativo.use-case';
import { CriarEventoUseCase } from './application/use-cases/criar-evento.use-case';
import { EditarEventoUseCase } from './application/use-cases/editar-evento.use-case';
import { ExcluirEventoUseCase } from './application/use-cases/excluir-evento.use-case';
import { BuscarEventoUseCase } from './application/use-cases/buscar-evento.use-case';
import { ListarEventoUseCase } from './application/use-cases/listar-evento.use-case';
import { EventoCrudRegistroLeituraAdapter } from './infrastructure/adapters/evento-crud-registro-leitura.adapter';
import { EventoCrudListaLeituraAdapter } from './infrastructure/adapters/evento-crud-lista-leitura.adapter';
import { OrganizadoresModule } from '../organizadores/organizadores.module';
import {
  ORGANIZADOR_ATIVO_PORT,
  OrganizadorAtivoPort,
} from './application/ports/organizador-ativo.port';

@Module({
  imports: [
    TypeOrmModule.forFeature([Evento]),
    AuditoriaModule,
    OrganizadoresModule,
  ],
  controllers: [EventoController, EventoAtivoController],
  providers: [
    EventoRepository,
    {
      provide: EVENTO_REPOSITORIO_PORT,
      useExisting: EventoRepository,
    },
    EventosService,
    {
      provide: EVENTO_ATIVO_PORT,
      useExisting: EventoRepository,
    },
    {
      provide: ConsultarEventoAtivoUseCase,
      useFactory: (eventoAtivo: EventoAtivoPort) =>
        new ConsultarEventoAtivoUseCase(eventoAtivo),
      inject: [EVENTO_ATIVO_PORT],
    },
    {
      provide: CRUD_ESCRITA_PORT,
      useExisting: EventosService,
    },
    {
      provide: ExecutarEscritaCrud,
      useFactory: (
        escrita: CrudEscritaPort<Evento, CreateEventoDto, UpdateEventoDto>,
      ) => new ExecutarEscritaCrud(escrita),
      inject: [CRUD_ESCRITA_PORT],
    },
    {
      provide: ConsultarCrud,
      useFactory: (
        registro: CrudRegistroLeituraPort<Evento>,
        lista: CrudListaLeituraPort<Evento>,
        permissoes: CrudPermissoesPort,
        mascara: MascaraCrudPort<Evento>,
      ) =>
        new ConsultarCrud(
          registro,
          lista,
          permissoes,
          mascara,
          eventoCrudConfig,
        ),
      inject: [
        CRUD_REGISTRO_LEITURA_PORT,
        CRUD_LISTA_LEITURA_PORT,
        CRUD_PERMISSOES_PORT,
        MASCARA_CRUD_PORT,
      ],
    },
    {
      provide: CriarEventoUseCase,
      useFactory: (
        repositorio: EventoPort,
        organizadorAtivo: OrganizadorAtivoPort,
      ) => new CriarEventoUseCase(repositorio, organizadorAtivo),
      inject: [EventoRepository, ORGANIZADOR_ATIVO_PORT],
    },
    {
      provide: EditarEventoUseCase,
      useFactory: (
        repositorio: EventoPort,
        organizadorAtivo: OrganizadorAtivoPort,
      ) => new EditarEventoUseCase(repositorio, organizadorAtivo),
      inject: [EventoRepository, ORGANIZADOR_ATIVO_PORT],
    },
    {
      provide: ExcluirEventoUseCase,
      useFactory: (repositorio: EventoPort) =>
        new ExcluirEventoUseCase(repositorio),
      inject: [EventoRepository],
    },
    {
      provide: BuscarEventoUseCase,
      useFactory: (repositorio: EventoPort) =>
        new BuscarEventoUseCase(repositorio),
      inject: [EventoRepository],
    },
    {
      provide: ListarEventoUseCase,
      useFactory: (repositorio: EventoPort) =>
        new ListarEventoUseCase(repositorio),
      inject: [EventoRepository],
    },
    {
      provide: CRUD_REGISTRO_LEITURA_PORT,
      useExisting: EventoCrudRegistroLeituraAdapter,
    },
    {
      provide: CRUD_LISTA_LEITURA_PORT,
      useExisting: EventoCrudListaLeituraAdapter,
    },
    EventoCrudRegistroLeituraAdapter,
    EventoCrudListaLeituraAdapter,
  ],
  exports: [
    EventosService,
    ConsultarEventoAtivoUseCase,
    EVENTO_REPOSITORIO_PORT,
    EVENTO_ATIVO_PORT,
  ],
})
export class EventoModule {}

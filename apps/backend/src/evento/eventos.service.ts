import { Injectable } from '@nestjs/common';
import { CrudEscritaPort } from '../common/crud/application/ports/crud-escrita.port';
import { AuthenticatedUser } from '../common/crud/crud.types';
import { CriarEventoUseCase } from './application/use-cases/criar-evento.use-case';
import { EditarEventoUseCase } from './application/use-cases/editar-evento.use-case';
import { ExcluirEventoUseCase } from './application/use-cases/excluir-evento.use-case';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { Evento } from './entities/evento.entity';

@Injectable()
export class EventosService
  implements CrudEscritaPort<Evento, CreateEventoDto, UpdateEventoDto>
{
  constructor(
    private readonly criarEvento: CriarEventoUseCase,
    private readonly editarEvento: EditarEventoUseCase,
    private readonly excluirEvento: ExcluirEventoUseCase,
  ) {}

  create(
    dto: CreateEventoDto,
    _user: AuthenticatedUser | null,
  ): Promise<Evento> {
    return this.criarEvento.executar(dto);
  }

  update(
    id: string,
    dto: UpdateEventoDto,
    _user: AuthenticatedUser | null,
  ): Promise<Evento> {
    return this.editarEvento.executar(id, dto);
  }

  async remove(
    id: string,
    version: number,
    _user: AuthenticatedUser | null,
  ): Promise<void> {
    await this.excluirEvento.executar(id, version);
  }
}

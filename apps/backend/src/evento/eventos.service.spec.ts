import { AuthenticatedUser } from '../common/crud/crud.types';
import { CriarEventoUseCase } from './application/use-cases/criar-evento.use-case';
import { EditarEventoUseCase } from './application/use-cases/editar-evento.use-case';
import { ExcluirEventoUseCase } from './application/use-cases/excluir-evento.use-case';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { Evento } from './entities/evento.entity';
import { EventosService } from './eventos.service';

describe('EventosService', () => {
  const user: AuthenticatedUser = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'admin@ueg.br',
    nome: 'Admin',
  };
  const evento = {
    id: '22222222-2222-2222-2222-222222222222',
  } as Evento;

  it('delegates create to CriarEventoUseCase', async () => {
    const criar = { executar: jest.fn().mockResolvedValue(evento) };
    const editar = { executar: jest.fn() };
    const excluir = { executar: jest.fn() };
    const service = new EventosService(
      criar as unknown as CriarEventoUseCase,
      editar as unknown as EditarEventoUseCase,
      excluir as unknown as ExcluirEventoUseCase,
    );
    const dto = { titulo: 'Evento' } as CreateEventoDto;

    await expect(service.create(dto, user)).resolves.toBe(evento);
    expect(criar.executar).toHaveBeenCalledWith(dto);
  });

  it('delegates update to EditarEventoUseCase', async () => {
    const criar = { executar: jest.fn() };
    const editar = { executar: jest.fn().mockResolvedValue(evento) };
    const excluir = { executar: jest.fn() };
    const service = new EventosService(
      criar as unknown as CriarEventoUseCase,
      editar as unknown as EditarEventoUseCase,
      excluir as unknown as ExcluirEventoUseCase,
    );
    const dto = { titulo: 'Evento atualizado', version: 2 } as UpdateEventoDto;

    await expect(service.update(evento.id, dto, user)).resolves.toBe(evento);
    expect(editar.executar).toHaveBeenCalledWith(evento.id, dto);
  });

  it('delegates remove with id and version', async () => {
    const criar = { executar: jest.fn() };
    const editar = { executar: jest.fn() };
    const excluir = { executar: jest.fn().mockResolvedValue(true) };
    const service = new EventosService(
      criar as unknown as CriarEventoUseCase,
      editar as unknown as EditarEventoUseCase,
      excluir as unknown as ExcluirEventoUseCase,
    );

    await expect(service.remove(evento.id, 3, user)).resolves.toBeUndefined();
    expect(excluir.executar).toHaveBeenCalledWith(evento.id, 3);
  });
});

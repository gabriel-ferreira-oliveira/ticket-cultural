import { ExcluirEventoUseCase } from './excluir-evento.use-case';
import { EventoPort } from '../ports/evento.port';
import { Evento } from '../../entities/evento.entity';
import { EventoNaoEncontradoError } from '../../domain/errors/evento_nao-encontrado';

describe('ExcluirEventoUseCase', () => {
  it('delega a exclusao com id e versao', async () => {
    const evento = { id: '22222222-2222-2222-2222-222222222222' } as Evento;
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(evento),
      deletar: jest.fn().mockResolvedValue(true),
    };
    const useCase = new ExcluirEventoUseCase(
      repositorio as unknown as EventoPort,
    );

    await expect(useCase.executar(evento.id, 2)).resolves.toBe(true);
    expect(repositorio.deletar).toHaveBeenCalledWith(evento.id, 2);
  });

  it('informa que o evento nao existe', async () => {
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(null),
      deletar: jest.fn(),
    };
    const useCase = new ExcluirEventoUseCase(
      repositorio as unknown as EventoPort,
    );

    await expect(useCase.executar('evento-inexistente', 1)).rejects.toMatchObject({
      name: 'EventoNaoEncontradoErro',
      message: 'Evento não foi encontrado',
    } satisfies Partial<EventoNaoEncontradoError>);
    expect(repositorio.deletar).not.toHaveBeenCalled();
  });

  it('informa conflito otimista ao excluir com versao desatualizada', async () => {
    const evento = { id: '22222222-2222-2222-2222-222222222222' } as Evento;
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(evento),
      deletar: jest.fn().mockResolvedValue(null),
    };
    const useCase = new ExcluirEventoUseCase(
      repositorio as unknown as EventoPort,
    );

    try {
      await useCase.executar(evento.id, 1);
      throw new Error('Era esperado um conflito otimista');
    } catch (error) {
      expect(error).toMatchObject({ code: 'OPTIMISTIC_LOCK_CONFLICT' });
      expect(error).toHaveProperty('getStatus');
      expect((error as { getStatus(): number }).getStatus()).toBe(409);
    }
  });
});

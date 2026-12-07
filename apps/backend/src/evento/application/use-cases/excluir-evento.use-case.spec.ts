import { ExcluirEventoUseCase } from './excluir-evento.use-case';
import { EventoPort } from '../ports/evento.port';
import { Evento } from '../../entities/evento.entity';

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
});

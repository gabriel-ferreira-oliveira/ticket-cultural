import { EventoPort } from '../ports/evento.port';
import { BuscarEventoUseCase } from './buscar-evento.use-case';
import { ListarEventoUseCase } from './listar-evento.use-case';
import { Evento } from '../../entities/evento.entity';
import { EventoNaoEncontradoError } from '../../domain/errors/evento_nao-encontrado';

describe('Consulta de eventos', () => {
  it('retorna o evento encontrado', async () => {
    const evento = { id: 'evento-1' } as Evento;
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(evento),
    };
    const useCase = new BuscarEventoUseCase(
      repositorio as unknown as EventoPort,
    );

    await expect(useCase.executar(evento.id)).resolves.toBe(evento);
  });

  it('dispara erro significativo ao buscar evento inexistente', async () => {
    const repositorio = { buscar: jest.fn().mockResolvedValue(null) };
    const useCase = new BuscarEventoUseCase(
      repositorio as unknown as EventoPort,
    );

    await expect(useCase.executar('inexistente')).rejects.toMatchObject({
      name: 'EventoNaoEncontradoErro',
      message: 'Evento não foi encontrado',
    } satisfies Partial<EventoNaoEncontradoError>);
  });

  it('mantem a delegacao dos filtros de listagem', async () => {
    const eventos = [{ id: 'evento-1' }] as Evento[];
    const repositorio = {
      listar: jest.fn().mockResolvedValue(eventos),
    };
    const useCase = new ListarEventoUseCase(
      repositorio as unknown as EventoPort,
    );
    const filtros = { titulo: 'Orquestra' };

    await expect(useCase.executar(filtros)).resolves.toBe(eventos);
    expect(repositorio.listar).toHaveBeenCalledWith(filtros);
  });

  it('mantem a delegacao da consulta paginada', async () => {
    const resultado = { items: [] as Evento[], total: 0 };
    const repositorio = {
      listarPaginado: jest.fn().mockResolvedValue(resultado),
    };
    const useCase = new ListarEventoUseCase(
      repositorio as unknown as EventoPort,
    );
    const consulta = { page: 2, limit: 10, filters: [], sort: [] };

    await expect(useCase.executarPaginado(consulta)).resolves.toBe(resultado);
    expect(repositorio.listarPaginado).toHaveBeenCalledWith(consulta);
  });
});

import { HttpStatus } from '@nestjs/common';
import { EditarEventoUseCase } from './editar-evento.use-case';
import { EventoPort } from '../ports/evento.port';
import { Evento } from '../../entities/evento.entity';
import { UpdateEventoDto } from '../../dto/update-evento.dto';
import { EventoNaoEncontradoError } from '../../domain/errors/evento_nao-encontrado';
import { DataConflitanteErro } from '../../domain/errors/evento_data-conflitante';
import { AntecedenciaEmissaoConflito } from '../../domain/errors/evento_antecedencia-emissao-conflito';
import { DataFimAnteriorIgualInicioError } from '../../domain/errors/evento_data-fim-anterior-igual-data-inicio';

describe('EditarEventoUseCase', () => {
  const organizadorAtivo = {
    estaAtivo: jest.fn().mockResolvedValue(true),
  };
  const inicio = new Date(Date.now() + 7 * 86400000);
  const fim = new Date(inicio.getTime() + 2 * 3600000);
  const evento = {
    id: 'evento-1',
    titulo: 'Evento',
    descricao: 'Descricao',
    antecedencia_emissao_hora: 24,
    tempo_tolerancia: 10,
    status: 'Não Iniciado',
    id_organizador: 'organizador-ativo',
    data_horario_inicio: inicio,
    data_horario_fim: fim,
    version: 2,
  } as Evento;

  it('edita preservando os campos nao informados', async () => {
    const atualizado = { ...evento, titulo: 'Novo titulo', version: 3 } as Evento;
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(evento),
      existeEventoNaData: jest.fn().mockResolvedValue(false),
      editar: jest.fn().mockResolvedValue(atualizado),
    };
    const useCase = new EditarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );

    await expect(
      useCase.executar(evento.id, {
        titulo: 'Novo titulo',
        version: 2,
      } as UpdateEventoDto),
    ).resolves.toBe(atualizado);
    expect(repositorio.editar).toHaveBeenCalledWith(
      evento.id,
      expect.objectContaining({
        titulo: 'Novo titulo',
        descricao: evento.descricao,
        data_horario_inicio: inicio,
        data_horario_fim: fim,
        antecedencia_emissao_hora: 24,
        version: 2,
      }),
    );
  });

  it('informa erro significativo quando o evento nao existe', async () => {
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(null),
      existeEventoNaData: jest.fn(),
      editar: jest.fn(),
    };
    const useCase = new EditarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );

    await expect(
      useCase.executar('inexistente', { version: 1 } as UpdateEventoDto),
    ).rejects.toMatchObject({
      name: 'EventoNaoEncontradoErro',
      message: 'Evento não foi encontrado',
    } satisfies Partial<EventoNaoEncontradoError>);
    expect(repositorio.existeEventoNaData).not.toHaveBeenCalled();
  });

  it('rejeita conflito na data atual e exclui o proprio evento', async () => {
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(evento),
      existeEventoNaData: jest.fn().mockResolvedValue(true),
      editar: jest.fn(),
    };
    const useCase = new EditarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );

    await expect(
      useCase.executar(evento.id, { version: 2 } as UpdateEventoDto),
    ).rejects.toMatchObject({
      name: 'DataConflitanteEventoError',
      message: `Não é possível realizar a operação porque já existe um evento para a data escolhida (${String(inicio.getDate()).padStart(2, '0')}/${String(inicio.getMonth() + 1).padStart(2, '0')}/${inicio.getFullYear()}).`,
    } satisfies Partial<DataConflitanteErro>);
    expect(repositorio.existeEventoNaData).toHaveBeenCalledWith(
      evento.data_horario_inicio,
      evento.id,
    );
    expect(repositorio.editar).not.toHaveBeenCalled();
  });

  it('permite manter o mesmo inicio no proprio evento', async () => {
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(evento),
      existeEventoNaData: jest.fn().mockResolvedValue(false),
      editar: jest.fn().mockResolvedValue(evento),
    };
    const useCase = new EditarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );

    await expect(
      useCase.executar(evento.id, { version: 2 } as UpdateEventoDto),
    ).resolves.toBe(evento);
    expect(repositorio.existeEventoNaData).toHaveBeenCalledWith(
      evento.data_horario_inicio,
      evento.id,
    );
  });

  it('rejeita janela menor que a antecedencia configurada', async () => {
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(evento),
      existeEventoNaData: jest.fn().mockResolvedValue(false),
      editar: jest.fn(),
    };
    const useCase = new EditarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );
    const novoInicio = new Date(Date.now() + 3600000);

    await expect(
      useCase.executar(evento.id, {
        data_horario_inicio: novoInicio,
        version: 2,
      } as UpdateEventoDto),
    ).rejects.toMatchObject({
      name: 'AntecedenciaEmissaoJanelaInvalidaErro',
      message: 'Tempo de 24h é conflitante com janela de tempo atual do início',
    } satisfies Partial<AntecedenciaEmissaoConflito>);
  });

  it('rejeita termino igual ou anterior ao inicio', async () => {
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(evento),
      existeEventoNaData: jest.fn().mockResolvedValue(false),
      editar: jest.fn(),
    };
    const useCase = new EditarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );

    await expect(
      useCase.executar(evento.id, {
        data_horario_fim: inicio,
        version: 2,
      } as UpdateEventoDto),
    ).rejects.toMatchObject({
      name: 'DataFimAntEqDataInicioErro',
      message: 'Data de fim inválida | Conflito data início',
    } satisfies Partial<DataFimAnteriorIgualInicioError>);
  });

  it('retorna conflito otimista quando o registro mudou', async () => {
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(evento),
      existeEventoNaData: jest.fn().mockResolvedValue(false),
      editar: jest.fn().mockResolvedValue(null),
    };
    const useCase = new EditarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );

    try {
      await useCase.executar(evento.id, { version: 1 } as UpdateEventoDto);
      throw new Error('Era esperado um conflito otimista');
    } catch (error) {
      expect(error).toMatchObject({ code: 'OPTIMISTIC_LOCK_CONFLICT' });
      expect((error as { getStatus(): number }).getStatus()).toBe(
        HttpStatus.CONFLICT,
      );
    }
  });

  it('rejeita novo vínculo com organizador inativo', async () => {
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(evento),
      existeEventoNaData: jest.fn().mockResolvedValue(false),
      editar: jest.fn(),
    };
    const organizadorInativo = {
      estaAtivo: jest.fn().mockResolvedValue(false),
    };
    const useCase = new EditarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorInativo,
    );

    await expect(
      useCase.executar(evento.id, {
        id_organizador: 'organizador-inativo',
        version: 2,
      } as UpdateEventoDto),
    ).rejects.toMatchObject({
      code: 'ORGANIZADOR_NOT_FOUND_OR_DISABLED',
      details: [expect.objectContaining({ field: 'id_organizador' })],
    });
    expect(organizadorInativo.estaAtivo).toHaveBeenCalledWith(
      'organizador-inativo',
    );
    expect(repositorio.editar).not.toHaveBeenCalled();
  });

  it('preserva vínculo atual sem revalidar organizador ao editar outros campos', async () => {
    const repositorio = {
      buscar: jest.fn().mockResolvedValue(evento),
      existeEventoNaData: jest.fn().mockResolvedValue(false),
      editar: jest.fn().mockResolvedValue(evento),
    };
    const organizadorInativo = {
      estaAtivo: jest.fn().mockResolvedValue(false),
    };
    const useCase = new EditarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorInativo,
    );

    await expect(
      useCase.executar(evento.id, { version: 2 } as UpdateEventoDto),
    ).resolves.toBe(evento);
    expect(organizadorInativo.estaAtivo).not.toHaveBeenCalled();
    expect(repositorio.editar).toHaveBeenCalledWith(
      evento.id,
      expect.objectContaining({ id_organizador: evento.id_organizador }),
    );
  });
});

import { CriarEventoUseCase } from './criar-evento.use-case';
import { EventoPort } from '../ports/evento.port';
import { CreateEventoDto } from '../../dto/create-evento.dto';
import { Evento } from '../../entities/evento.entity';
import { DataConflitanteErro } from '../../domain/errors/evento_data-conflitante';
import { CamposObrigatoriosError } from '../../domain/errors/evento_campos-obrigatorios';
import { AntecedenciaEmissaoConflito } from '../../domain/errors/evento_antecedencia-emissao-conflito';
import { DataFimAnteriorIgualInicioError } from '../../domain/errors/evento_data-fim-anterior-igual-data-inicio';

describe('CriarEventoUseCase', () => {
  const organizadorAtivo = {
    estaAtivo: jest.fn().mockResolvedValue(true),
  };
  const inicio = new Date(Date.now() + 7 * 86400000);
  const fim = new Date(inicio.getTime() + 2 * 3600000);
  const dto: CreateEventoDto = {
    id_organizador: 'organizador-ativo',
    titulo: 'Evento',
    descricao: 'Descricao',
    antecedencia_emissao_hora: 24,
    tempo_tolerancia: 10,
    status: 'agendado',
    data_horario_inicio: inicio,
    data_horario_fim: fim,
  };

  it('persiste o evento apos as verificacoes existentes', async () => {
    const evento = { id: '2' } as Evento;
    const repositorio = {
      existeEventoNaData: jest.fn().mockResolvedValue(false),
      criar: jest.fn().mockResolvedValue(evento),
    };
    const useCase = new CriarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );

    await expect(useCase.executar(dto)).resolves.toBe(evento);
    expect(repositorio.existeEventoNaData).toHaveBeenCalledWith(inicio);
    expect(repositorio.criar).toHaveBeenCalledWith({
      ...dto,
      status: 'Não Iniciado',
    });
  });

  it('rejeita a data de inicio quando ja existe evento no mesmo dia', async () => {
    const repositorio = {
      existeEventoNaData: jest.fn().mockResolvedValue(true),
      criar: jest.fn(),
    };
    const useCase = new CriarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );

    await expect(useCase.executar(dto)).rejects.toMatchObject({
      name: 'DataConflitanteEventoError',
      message: `Não é possível realizar a operação porque já existe um evento para a data escolhida (${String(inicio.getDate()).padStart(2, '0')}/${String(inicio.getMonth() + 1).padStart(2, '0')}/${inicio.getFullYear()}).`,
    } satisfies Partial<DataConflitanteErro>);
    expect(repositorio.existeEventoNaData).toHaveBeenCalledWith(inicio);
    expect(repositorio.criar).not.toHaveBeenCalled();
  });

  it('rejeita quando qualquer campo obrigatorio esta ausente', async () => {
    const repositorio = {
      listar: jest.fn(),
      criar: jest.fn(),
    };
    const useCase = new CriarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );
    const incompleto = { ...dto, titulo: '   ' };

    await expect(useCase.executar(incompleto)).rejects.toMatchObject({
      name: 'CamposObrigatoriosErro',
      message: 'Campos obrigatórios não preenchidos',
    } satisfies Partial<CamposObrigatoriosError>);
    expect(repositorio.criar).not.toHaveBeenCalled();
  });

  it('rejeita quando a data de fim nao vem depois da data de inicio', async () => {
    const repositorio = {
      listar: jest.fn(),
      criar: jest.fn(),
    };
    const useCase = new CriarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );
    const invalido = { ...dto, data_horario_fim: dto.data_horario_inicio };

    await expect(useCase.executar(invalido)).rejects.toMatchObject({
      name: 'DataFimAntEqDataInicioErro',
      message: 'Data de fim inválida | Conflito data início',
    } satisfies Partial<DataFimAnteriorIgualInicioError>);
  });

  it('rejeita quando o inicio esta dentro da antecedencia configurada', async () => {
    const repositorio = {
      existeEventoNaData: jest.fn().mockResolvedValue(false),
      criar: jest.fn(),
    };
    const useCase = new CriarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );
    const dtoSemAntecedencia = {
      ...dto,
      antecedencia_emissao_hora: 24,
      data_horario_inicio: new Date(Date.now() + 3600000),
      data_horario_fim: new Date(Date.now() + 2 * 3600000),
    };

    await expect(useCase.executar(dtoSemAntecedencia)).rejects.toMatchObject({
      name: 'AntecedenciaEmissaoJanelaInvalidaErro',
      message: 'Tempo de 24h é conflitante com janela de tempo atual do início',
    } satisfies Partial<AntecedenciaEmissaoConflito>);
    expect(repositorio.criar).not.toHaveBeenCalled();
  });

  it('propaga falha do repositorio sem transforma-la em sucesso', async () => {
    const falha = new Error('Falha ao persistir evento');
    const repositorio = {
      existeEventoNaData: jest.fn().mockResolvedValue(false),
      criar: jest.fn().mockRejectedValue(falha),
    };
    const useCase = new CriarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorAtivo,
    );

    await expect(useCase.executar(dto)).rejects.toBe(falha);
  });

  it('rejeita organizador inativo antes de persistir', async () => {
    const repositorio = {
      existeEventoNaData: jest.fn().mockResolvedValue(false),
      criar: jest.fn(),
    };
    const organizadorInativo = {
      estaAtivo: jest.fn().mockResolvedValue(false),
    };
    const useCase = new CriarEventoUseCase(
      repositorio as unknown as EventoPort,
      organizadorInativo,
    );

    await expect(useCase.executar(dto)).rejects.toMatchObject({
      code: 'ORGANIZADOR_NOT_FOUND_OR_DISABLED',
      details: [expect.objectContaining({ field: 'id_organizador' })],
    });
    expect(organizadorInativo.estaAtivo).toHaveBeenCalledWith(
      dto.id_organizador,
    );
    expect(repositorio.criar).not.toHaveBeenCalled();
  });
});

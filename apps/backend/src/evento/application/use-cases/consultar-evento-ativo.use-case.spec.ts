import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../common/exceptions/business.exception';
import type { Evento } from '../../entities/evento.entity';
import type { EventoAtivoPort } from '../ports/evento-ativo.port';
import { ConsultarEventoAtivoUseCase } from './consultar-evento-ativo.use-case';

const instante = new Date(2026, 11, 8, 12);

function criarEvento(overrides: Partial<Evento> = {}): Evento {
  return {
    id: 'evento-1',
    titulo: 'Evento Cultural',
    descricao: 'Apresentação',
    antecedencia_emissao_hora: 2,
    tempo_tolerancia: 30,
    status: 'Não Iniciado',
    data_horario_inicio: new Date(2026, 11, 8, 14),
    data_horario_fim: new Date(2026, 11, 8, 16),
    deletedAt: null,
    ...overrides,
  } as Evento;
}

function garantirBusinessException(erro: unknown): BusinessException {
  if (!(erro instanceof BusinessException)) {
    throw new Error('Esperava uma BusinessException.');
  }
  return erro;
}

describe('ConsultarEventoAtivoUseCase', () => {
  it('retorna o evento ativo sem consultar os próximos', async () => {
    const evento = criarEvento();
    const port: EventoAtivoPort = {
      listarEventosComJanelaAberta: jest.fn().mockResolvedValue([evento]),
      listarEventosDoDia: jest.fn(),
    };
    const useCase = new ConsultarEventoAtivoUseCase(port);

    await expect(useCase.executar(instante)).resolves.toEqual({
      eventoAtivo: {
        evento,
        encerraEm: new Date(2026, 11, 8, 14, 30),
      },
      proximoEvento: null,
    });
    expect(port.listarEventosDoDia).not.toHaveBeenCalled();
  });

  it('retorna o próximo evento do dia e horário de abertura se não houver ativo', async () => {
    const evento = criarEvento({
      antecedencia_emissao_hora: 1,
      data_horario_inicio: new Date(2026, 11, 8, 14),
    });
    const port: EventoAtivoPort = {
      listarEventosComJanelaAberta: jest.fn().mockResolvedValue([]),
      listarEventosDoDia: jest.fn().mockResolvedValue([evento]),
    };
    const useCase = new ConsultarEventoAtivoUseCase(port);

    await expect(useCase.executar(instante)).resolves.toMatchObject({
      eventoAtivo: null,
      proximoEvento: {
        evento,
        aberturaEm: new Date(2026, 11, 8, 13),
      },
    });
    expect(port.listarEventosDoDia).toHaveBeenCalledWith(
      new Date(2026, 11, 8),
      new Date(2026, 11, 9),
      instante,
    );
  });

  it('retorna ausência explícita quando não há ativo nem próxima abertura hoje', async () => {
    const port: EventoAtivoPort = {
      listarEventosComJanelaAberta: jest.fn().mockResolvedValue([]),
      listarEventosDoDia: jest.fn().mockResolvedValue([]),
    };

    await expect(
      new ConsultarEventoAtivoUseCase(port).executar(instante),
    ).resolves.toEqual({
      eventoAtivo: null,
      proximoEvento: null,
    });
  });

  it('falha explicitamente se mais de um evento estiver ativo ao mesmo tempo', async () => {
    const port: EventoAtivoPort = {
      listarEventosComJanelaAberta: jest
        .fn()
        .mockResolvedValue([criarEvento(), criarEvento({ id: 'evento-2' })]),
      listarEventosDoDia: jest.fn(),
    };

    const erro = garantirBusinessException(
      await new ConsultarEventoAtivoUseCase(port)
        .executar(instante)
        .catch((error: unknown) => error),
    );
    expect(erro.code).toBe('EVENTOS_ATIVOS_SOBREPOSTOS');
    expect(erro.getStatus()).toBe(HttpStatus.CONFLICT);
  });
});

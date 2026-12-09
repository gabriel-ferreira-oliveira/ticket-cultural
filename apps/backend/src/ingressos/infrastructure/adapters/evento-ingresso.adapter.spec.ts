import { Evento } from '../../../evento/entities/evento.entity';
import type { EventoPort as EventoDominioPort } from '../../../evento/application/ports/evento.port';
import type { EventoAtivoPort } from '../../../evento/application/ports/evento-ativo.port';
import { EventoIngressoAdapter } from './evento-ingresso.adapter';

function criarEvento(overrides: Partial<Evento> = {}): Evento {
  return Object.assign(new Evento(), {
    id: 'evento-1',
    titulo: 'Concerto de Inverno',
    descricao: 'Orquestra',
    antecedencia_emissao_hora: 24,
    tempo_tolerancia: 15,
    status: 'Não Iniciado',
    data_horario_inicio: new Date('2026-12-08T20:00:00.000Z'),
    data_horario_fim: new Date('2026-12-08T22:00:00.000Z'),
    ...overrides,
  });
}

function ativosVazios(): EventoAtivoPort {
  return {
    listarEventosComJanelaAberta: jest.fn().mockResolvedValue([]),
    listarEventosDoDia: jest.fn().mockResolvedValue([]),
  };
}

describe('EventoIngressoAdapter', () => {
  it('mapeia o evento real para o resumo do ingresso', async () => {
    const eventos = {
      buscar: jest.fn().mockResolvedValue(criarEvento()),
    };
    const ativos = {
      listarEventosComJanelaAberta: jest
        .fn()
        .mockResolvedValue([criarEvento()]),
      listarEventosDoDia: jest.fn().mockResolvedValue([]),
    };
    const adapter = new EventoIngressoAdapter(
      eventos as unknown as EventoDominioPort,
      ativos,
    );

    await expect(adapter.buscar('evento-1')).resolves.toEqual({
      id: 'evento-1',
      titulo: 'Concerto de Inverno',
      inicio: new Date('2026-12-08T20:00:00.000Z'),
      fim: new Date('2026-12-08T22:00:00.000Z'),
      antecedenciaEmissaoHoras: 24,
      toleranciaEmissaoMinutos: 15,
      status: 'NAO_INICIADO',
    });

    const agora = new Date();
    await expect(adapter.listarDisponiveis(agora)).resolves.toHaveLength(
      1,
    );
    expect(ativos.listarEventosComJanelaAberta).toHaveBeenCalledWith(agora, null);
  });

  it('retorna null quando o evento não existe', async () => {
    const eventos = { buscar: jest.fn().mockResolvedValue(null) };
    const adapter = new EventoIngressoAdapter(
      eventos as unknown as EventoDominioPort,
      ativosVazios(),
    );

    await expect(adapter.buscar('evento-inexistente')).resolves.toBeNull();
  });

  it('normaliza os status em português para o enum do ingresso', async () => {
    const status = [
      ['Em Andamento', 'EM_ANDAMENTO'],
      ['Concluído', 'CONCLUIDO'],
      ['Cancelado', 'CANCELADO'],
      ['Desabilitado', 'DESABILITADO'],
    ] as const;

    for (const [rotulo, esperado] of status) {
      const eventos = {
        buscar: jest.fn().mockResolvedValue(criarEvento({ status: rotulo })),
      };
      const adapter = new EventoIngressoAdapter(
        eventos as unknown as EventoDominioPort,
        ativosVazios(),
      );
      await expect(adapter.buscar('evento-1')).resolves.toMatchObject({
        status: esperado,
      });
    }
  });
});

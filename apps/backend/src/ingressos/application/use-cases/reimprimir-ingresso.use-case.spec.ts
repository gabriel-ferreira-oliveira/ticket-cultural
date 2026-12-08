import type { AuthenticatedUser } from '../../../common/crud/crud.types';
import type { TransacaoPort } from '../../../common/transaction/transacao.port';
import { Ingresso } from '../../entities/ingresso.entity';
import type { EventoPort, EventoResumo } from '../ports/evento.port';
import type { IngressoRepositorioPort } from '../ports/ingresso-repositorio.port';
import { ObterComprovante } from './obter-comprovante.use-case';
import { ReimprimirIngresso } from './reimprimir-ingresso.use-case';

const EVENTO_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const USUARIO: AuthenticatedUser = {
  id: 99,
  email: 'operador@uec.br',
  nome: 'Operador',
};

const evento: EventoResumo = {
  id: EVENTO_ID,
  titulo: 'Concerto de Inverno',
  inicio: new Date('2026-12-08T20:00:00.000Z'),
  fim: new Date('2026-12-08T22:00:00.000Z'),
  antecedenciaEmissaoHoras: 24,
  toleranciaEmissaoMinutos: 15,
  status: 'NAO_INICIADO',
};

const comprovante = {
  numero: '2026-000001',
  titularNome: 'Maria Souza',
  titularCpfMascarado: '********725',
  eventoTitulo: 'Concerto de Inverno',
  eventoInicio: '2026-12-08T20:00:00.000Z',
  assentos: [],
  dependentes: [],
  viasImpressas: 2,
  emitidoEm: '2026-12-08T18:00:00.000Z',
  substituiViaAnterior: true,
  status: 'VALIDO' as const,
};

function ingressoValido(): Ingresso {
  return Object.assign(new Ingresso(), {
    id: 10,
    eventoId: EVENTO_ID,
    espectadorId: 1,
    status: 'VALIDO',
    version: 1,
    viasImpressas: 1,
    assentos: [],
    dependentes: [],
  });
}

interface Cenario {
  useCase: ReimprimirIngresso;
  ingressos: {
    buscarComRelacoes: jest.Mock;
    incrementarVias: jest.Mock;
  };
  eventos: { buscar: jest.Mock };
  auditoria: { registrar: jest.Mock };
  comprovante: { executar: jest.Mock };
  agora: { valor: Date };
}

function criarCenario(
  opcoes: {
    ingresso?: Ingresso | null;
    evento?: EventoResumo | null;
  } = {},
): Cenario {
  const ingresso =
    opcoes.ingresso === undefined ? ingressoValido() : opcoes.ingresso;
  const atualizado = Object.assign(ingressoValido(), { viasImpressas: 2 });
  const ingressos = {
    buscarComRelacoes: jest.fn().mockResolvedValue(ingresso),
    incrementarVias: jest.fn().mockResolvedValue(atualizado),
  };
  const eventos = {
    buscar: jest
      .fn()
      .mockResolvedValue(opcoes.evento === undefined ? evento : opcoes.evento),
  };
  const agora = { valor: new Date('2026-12-08T18:00:00.000Z') };
  const auditoria = { registrar: jest.fn().mockResolvedValue(undefined) };
  const transacao = {
    executar: jest.fn((fn: () => Promise<unknown>) => fn()),
  };
  const comprovanteUseCase = {
    executar: jest.fn().mockResolvedValue(comprovante),
  };

  const useCase = new ReimprimirIngresso(
    ingressos as unknown as IngressoRepositorioPort,
    eventos as unknown as EventoPort,
    { agora: () => agora.valor },
    auditoria,
    transacao as unknown as TransacaoPort,
    comprovanteUseCase as unknown as ObterComprovante,
  );

  return {
    useCase,
    ingressos,
    eventos,
    auditoria,
    comprovante: comprovanteUseCase,
    agora,
  };
}

describe('ReimprimirIngresso', () => {
  it('incrementa a via, audita e devolve o comprovante', async () => {
    const cenario = criarCenario();

    const resultado = await cenario.useCase.executar(
      10,
      { motivo: 'PERDA_DANO', version: 1 },
      USUARIO,
    );

    expect(resultado.viasImpressas).toBe(2);
    expect(cenario.ingressos.incrementarVias).toHaveBeenCalledWith(10, 1, 99);
    expect(cenario.auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ acao: 'REIMPRIMIR_INGRESSO' }),
    );
    expect(cenario.comprovante.executar).toHaveBeenCalledWith(10);
  });

  it('rejeita ingresso inexistente, cancelado ou sem motivo', async () => {
    await expect(
      criarCenario({ ingresso: null }).useCase.executar(
        10,
        { motivo: 'PERDA_DANO', version: 1 },
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_NOT_FOUND' });

    await expect(
      criarCenario({
        ingresso: Object.assign(ingressoValido(), { status: 'CANCELADO' }),
      }).useCase.executar(10, { motivo: 'PERDA_DANO', version: 1 }, USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_ALREADY_CANCELLED' });
  });

  it('rejeita evento ausente e reimpressão após o início', async () => {
    await expect(
      criarCenario({ evento: null }).useCase.executar(
        10,
        { motivo: 'PERDA_DANO', version: 1 },
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_EVENT_UNAVAILABLE' });

    const cenario = criarCenario();
    cenario.agora.valor = new Date('2026-12-08T20:00:00.000Z');
    await expect(
      cenario.useCase.executar(
        10,
        { motivo: 'PERDA_DANO', version: 1 },
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_OUTSIDE_REPRINT_WINDOW' });
  });

  it('rejeita versão antiga', async () => {
    const cenario = criarCenario();
    cenario.ingressos.incrementarVias.mockResolvedValue(null);

    await expect(
      cenario.useCase.executar(
        10,
        { motivo: 'PERDA_DANO', version: 1 },
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'OPTIMISTIC_LOCK_CONFLICT' });
    expect(cenario.comprovante.executar).not.toHaveBeenCalled();
  });
});

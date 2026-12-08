import type { AuthenticatedUser } from '../../../common/crud/crud.types';
import { PublicadorDeMapa } from '../../../common/events/publicador-de-mapa.service';
import type { TransacaoPort } from '../../../common/transaction/transacao.port';
import { Ingresso } from '../../entities/ingresso.entity';
import type { EventoPort, EventoResumo } from '../ports/evento.port';
import type { IngressoRepositorioPort } from '../ports/ingresso-repositorio.port';
import type { IngressoAssentoRepositorioPort } from '../ports/ingresso-assento-repositorio.port';
import { CancelarIngresso } from './cancelar-ingresso.use-case';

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

function ingressoValido(): Ingresso {
  return Object.assign(new Ingresso(), {
    id: 10,
    eventoId: EVENTO_ID,
    espectadorId: 1,
    status: 'VALIDO',
    version: 1,
    assentos: [],
    dependentes: [],
  });
}

interface Cenario {
  useCase: CancelarIngresso;
  ingressos: {
    buscarComRelacoes: jest.Mock;
    cancelar: jest.Mock;
  };
  ingressosAssentos: { cancelarPorIngresso: jest.Mock };
  eventos: { buscar: jest.Mock };
  perfis: { obterPerfil: jest.Mock };
  auditoria: { registrar: jest.Mock };
  publicador: { publicar: jest.Mock };
  agora: { valor: Date };
}

function criarCenario(
  opcoes: {
    ingresso?: Ingresso | null;
    evento?: EventoResumo | null;
    perfil?: 1 | 2 | null;
  } = {},
): Cenario {
  const ingresso =
    opcoes.ingresso === undefined ? ingressoValido() : opcoes.ingresso;
  const ingressos = {
    buscarComRelacoes: jest.fn().mockResolvedValue(ingresso),
    cancelar: jest.fn().mockResolvedValue(ingresso),
  };
  const ingressosAssentos = {
    cancelarPorIngresso: jest.fn().mockResolvedValue(1),
  };
  const eventos = {
    buscar: jest
      .fn()
      .mockResolvedValue(opcoes.evento === undefined ? evento : opcoes.evento),
  };
  const perfis = {
    obterPerfil: jest
      .fn()
      .mockResolvedValue(opcoes.perfil === undefined ? 2 : opcoes.perfil),
  };
  const agora = { valor: new Date('2026-12-08T18:00:00.000Z') };
  const auditoria = { registrar: jest.fn().mockResolvedValue(undefined) };
  const transacao = {
    executar: jest.fn((fn: () => Promise<unknown>) => fn()),
  };
  const publicador = { publicar: jest.fn() };

  const useCase = new CancelarIngresso(
    ingressos as unknown as IngressoRepositorioPort,
    ingressosAssentos as unknown as IngressoAssentoRepositorioPort,
    eventos as unknown as EventoPort,
    perfis,
    { agora: () => agora.valor },
    auditoria,
    transacao as unknown as TransacaoPort,
    publicador as unknown as PublicadorDeMapa,
  );

  return {
    useCase,
    ingressos,
    ingressosAssentos,
    eventos,
    perfis,
    auditoria,
    publicador,
    agora,
  };
}

describe('CancelarIngresso', () => {
  it('cancela, libera assentos, audita e publica o mapa', async () => {
    const cenario = criarCenario();

    const resultado = await cenario.useCase.executar(
      10,
      { motivo: 'Desistência', version: 1 },
      USUARIO,
    );

    expect(resultado.id).toBe(10);
    expect(cenario.ingressos.cancelar).toHaveBeenCalledWith(10, 1, {
      motivo: 'Desistência',
      usuarioId: 99,
      agora: cenario.agora.valor,
    });
    expect(cenario.ingressosAssentos.cancelarPorIngresso).toHaveBeenCalledWith(
      10,
      99,
    );
    expect(cenario.auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ acao: 'CANCELAR_INGRESSO' }),
    );
    expect(cenario.publicador.publicar).toHaveBeenCalled();
  });

  it('rejeita ingresso inexistente, já cancelado ou sem motivo', async () => {
    await expect(
      criarCenario({ ingresso: null }).useCase.executar(
        10,
        { motivo: 'x', version: 1 },
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_NOT_FOUND' });

    await expect(
      criarCenario({
        ingresso: Object.assign(ingressoValido(), { status: 'CANCELADO' }),
      }).useCase.executar(10, { motivo: 'x', version: 1 }, USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_ALREADY_CANCELLED' });

    await expect(
      criarCenario().useCase.executar(
        10,
        { motivo: '   ', version: 1 },
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_CANCEL_REASON_REQUIRED' });
  });

  it('rejeita evento ausente, perfil ausente e janela por perfil', async () => {
    await expect(
      criarCenario({ evento: null }).useCase.executar(
        10,
        { motivo: 'x', version: 1 },
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_EVENT_UNAVAILABLE' });

    await expect(
      criarCenario({ perfil: null }).useCase.executar(
        10,
        { motivo: 'x', version: 1 },
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });

    const funcionario = criarCenario({ perfil: 1 });
    funcionario.agora.valor = new Date('2026-12-08T21:00:00.000Z');
    await expect(
      funcionario.useCase.executar(10, { motivo: 'x', version: 1 }, USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_OUTSIDE_CANCEL_WINDOW' });

    const administrador = criarCenario({ perfil: 2 });
    administrador.agora.valor = new Date('2026-12-08T23:00:00.000Z');
    await expect(
      administrador.useCase.executar(10, { motivo: 'x', version: 1 }, USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_OUTSIDE_CANCEL_WINDOW' });
  });

  it('rejeita versão antiga e não publica o mapa', async () => {
    const cenario = criarCenario();
    cenario.ingressos.cancelar.mockResolvedValue(null);

    await expect(
      cenario.useCase.executar(10, { motivo: 'x', version: 1 }, USUARIO),
    ).rejects.toMatchObject({ code: 'OPTIMISTIC_LOCK_CONFLICT' });
    expect(cenario.publicador.publicar).not.toHaveBeenCalled();
  });
});

import type { AuthenticatedUser } from '../../../common/crud/crud.types';
import { PublicadorDeMapa } from '../../../common/events/publicador-de-mapa.service';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import type { TransacaoPort } from '../../../common/transaction/transacao.port';
import type { AssentoEmissaoRegistro } from '../../../assentos/application/ports/assento-emissao.port';
import { Ingresso } from '../../entities/ingresso.entity';
import { IngressoAssento } from '../../entities/ingresso-assento.entity';
import { IngressoDependente } from '../../entities/ingresso-dependente.entity';
import type { EventoPort, EventoResumo } from '../ports/evento.port';
import type {
  EspectadorPort,
  EspectadorResumo,
} from '../ports/espectador.port';
import type { IngressoRepositorioPort } from '../ports/ingresso-repositorio.port';
import { TrocarAssento } from './trocar-assento.use-case';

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

const espectador: EspectadorResumo = {
  id: 1,
  nome: 'Maria Souza',
  cpf: '52998224725',
  dataNascimento: new Date('1990-05-10T00:00:00.000Z'),
  ativo: true,
  necessidade: null,
  dependentes: [
    {
      id: 1,
      nome: 'João Souza',
      dataNascimento: new Date('2015-03-12T00:00:00.000Z'),
      grauParentesco: 'Filho',
      necessidade: null,
    },
  ],
};

function ingressoAntigo(): Ingresso {
  return Object.assign(new Ingresso(), {
    id: 10,
    eventoId: EVENTO_ID,
    eventoTitulo: evento.titulo,
    eventoInicio: evento.inicio,
    eventoFim: evento.fim,
    espectadorId: 1,
    titularNome: 'Maria Souza',
    titularCpf: '52998224725',
    numero: '2026-000001',
    status: 'VALIDO',
    version: 1,
    viasImpressas: 1,
    assentos: [
      Object.assign(new IngressoAssento(), {
        id: 100,
        ingressoId: 10,
        eventoId: EVENTO_ID,
        assentoId: 'a1',
        assentoIdentificacao: 'A1',
        assentoTipo: 'SIMPLES',
        ingressoDependenteId: null,
        status: 'VALIDO',
      }),
      Object.assign(new IngressoAssento(), {
        id: 101,
        ingressoId: 10,
        eventoId: EVENTO_ID,
        assentoId: 'a2',
        assentoIdentificacao: 'A2',
        assentoTipo: 'SIMPLES',
        ingressoDependenteId: 50,
        status: 'VALIDO',
      }),
    ],
    dependentes: [
      Object.assign(new IngressoDependente(), {
        id: 50,
        ingressoId: 10,
        dependenteId: 1,
        dependenteNome: 'João Souza',
        grauParentesco: 'Filho',
      }),
    ],
  });
}

function assento(
  id: string,
  fila: string,
  numero: number,
): AssentoEmissaoRegistro {
  return {
    id,
    fila,
    numero,
    tipo: 'SIMPLES',
    preferencial: false,
    bloqueado: false,
    ocupado: false,
  };
}

interface Cenario {
  useCase: TrocarAssento;
  ingressos: {
    buscarComRelacoes: jest.Mock;
    cancelar: jest.Mock;
    criar: jest.Mock;
  };
  ingressosAssentos: { cancelarPorIngresso: jest.Mock; criar: jest.Mock };
  ingressosDependentes: { criar: jest.Mock };
  assentos: { carregarParaEmissao: jest.Mock };
  eventos: { buscar: jest.Mock };
  perfis: { obterPerfil: jest.Mock };
  auditoria: { registrar: jest.Mock };
  publicador: { publicar: jest.Mock };
  agora: { valor: Date };
  novo: { valor: Ingresso | null };
}

function criarCenario(
  opcoes: {
    antigo?: Ingresso | null;
    evento?: EventoResumo | null;
    perfil?: 1 | 2 | null;
    assentos?: AssentoEmissaoRegistro[];
  } = {},
): Cenario {
  const antigo = opcoes.antigo === undefined ? ingressoAntigo() : opcoes.antigo;
  const novo = { valor: null as Ingresso | null };
  const ingressos = {
    buscarComRelacoes: jest
      .fn()
      .mockImplementation((id: number) =>
        Promise.resolve(id === 10 ? antigo : novo.valor),
      ),
    cancelar: jest.fn().mockResolvedValue(antigo),
    criar: jest.fn().mockImplementation((dados: object) => {
      novo.valor = Object.assign(new Ingresso(), {
        id: 11,
        status: 'VALIDO',
        version: 1,
        assentos: [],
        dependentes: [],
        ...dados,
      });
      return Promise.resolve(novo.valor);
    }),
  };
  const ingressosAssentos = {
    cancelarPorIngresso: jest.fn().mockResolvedValue(2),
    criar: jest.fn().mockResolvedValue({ id: 1 }),
  };
  const ingressosDependentes = {
    criar: jest
      .fn()
      .mockImplementation((dados: { dependenteId: number }) =>
        Promise.resolve({ id: 60, ...dados }),
      ),
  };
  const assentosDisponiveis = opcoes.assentos ?? [
    assento('a3', 'A', 3),
    assento('a4', 'A', 4),
  ];
  const assentos = {
    carregarParaEmissao: jest
      .fn()
      .mockImplementation((_eventoId: string, ids: string[]) =>
        Promise.resolve(
          assentosDisponiveis.filter((item) => ids.includes(item.id)),
        ),
      ),
  };
  const eventos = {
    buscar: jest
      .fn()
      .mockResolvedValue(opcoes.evento === undefined ? evento : opcoes.evento),
  };
  const espectadores = {
    buscarPorId: jest.fn().mockResolvedValue(espectador),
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
  const transacaoContext = {
    atual: jest.fn().mockReturnValue({
      connection: { options: { type: 'postgres' } },
      query: jest.fn().mockResolvedValue(undefined),
    }),
  };
  const numeracao = {
    proximoNumero: jest.fn().mockResolvedValue('2026-000002'),
  };
  const publicador = { publicar: jest.fn() };

  const useCase = new TrocarAssento(
    ingressos as unknown as IngressoRepositorioPort,
    ingressosAssentos,
    ingressosDependentes,
    assentos,
    espectadores as unknown as EspectadorPort,
    eventos as unknown as EventoPort,
    perfis,
    { agora: () => agora.valor },
    auditoria,
    transacao as unknown as TransacaoPort,
    numeracao,
    transacaoContext as unknown as TransacaoContext,
    publicador as unknown as PublicadorDeMapa,
  );

  return {
    useCase,
    ingressos,
    ingressosAssentos,
    ingressosDependentes,
    assentos,
    eventos,
    perfis,
    auditoria,
    publicador,
    agora,
    novo,
  };
}

const dtoValido = {
  assentos: [{ assentoId: 'a3' }, { assentoId: 'a4', dependenteId: 1 }],
  version: 1,
};

describe('TrocarAssento', () => {
  it('cancela o antigo e cria o novo vinculado à origem', async () => {
    const cenario = criarCenario();

    const resultado = await cenario.useCase.executar(10, dtoValido, USUARIO);

    expect(resultado.id).toBe(11);
    expect(cenario.ingressos.cancelar).toHaveBeenCalledWith(10, 1, {
      motivo: 'Troca de assento',
      usuarioId: 99,
      agora: cenario.agora.valor,
    });
    expect(cenario.ingressos.criar).toHaveBeenCalledWith(
      expect.objectContaining({
        ingressoOrigemId: 10,
        numero: '2026-000002',
        viasImpressas: 1,
        status: 'VALIDO',
      }),
    );
    expect(cenario.ingressosDependentes.criar).toHaveBeenCalledWith(
      expect.objectContaining({ dependenteId: 1 }),
    );
    expect(cenario.ingressosAssentos.criar).toHaveBeenCalledTimes(2);
    expect(cenario.auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ acao: 'TROCAR_ASSENTO' }),
    );
    expect(cenario.publicador.publicar).toHaveBeenCalled();
  });

  it('rejeita ingresso inexistente/cancelado e evento ausente', async () => {
    await expect(
      criarCenario({ antigo: null }).useCase.executar(10, dtoValido, USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_NOT_FOUND' });

    await expect(
      criarCenario({
        antigo: Object.assign(ingressoAntigo(), { status: 'CANCELADO' }),
      }).useCase.executar(10, dtoValido, USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_ALREADY_CANCELLED' });

    await expect(
      criarCenario({ evento: null }).useCase.executar(10, dtoValido, USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_EVENT_UNAVAILABLE' });
  });

  it('rejeita perfil ausente e janela por perfil', async () => {
    await expect(
      criarCenario({ perfil: null }).useCase.executar(10, dtoValido, USUARIO),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });

    const funcionario = criarCenario({ perfil: 1 });
    funcionario.agora.valor = new Date('2026-12-08T21:00:00.000Z');
    await expect(
      funcionario.useCase.executar(10, dtoValido, USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_OUTSIDE_EXCHANGE_WINDOW' });
  });

  it('rejeita grupo diferente do ingresso original', async () => {
    await expect(
      criarCenario().useCase.executar(
        10,
        {
          assentos: [{ assentoId: 'a3' }, { assentoId: 'a4', dependenteId: 2 }],
          version: 1,
        },
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_DEPENDENT_INVALID' });
  });

  it('rejeita novo assento ocupado e versão antiga', async () => {
    const ocupado = criarCenario({
      assentos: [
        { ...assento('a3', 'A', 3), ocupado: true },
        assento('a4', 'A', 4),
      ],
    });
    await expect(
      ocupado.useCase.executar(10, dtoValido, USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_EXCHANGE_SEAT_UNAVAILABLE' });
    expect(ocupado.ingressos.cancelar).not.toHaveBeenCalled();

    const stale = criarCenario();
    stale.ingressos.cancelar.mockResolvedValue(null);
    await expect(
      stale.useCase.executar(10, dtoValido, USUARIO),
    ).rejects.toMatchObject({ code: 'OPTIMISTIC_LOCK_CONFLICT' });
    expect(stale.publicador.publicar).not.toHaveBeenCalled();
  });
});

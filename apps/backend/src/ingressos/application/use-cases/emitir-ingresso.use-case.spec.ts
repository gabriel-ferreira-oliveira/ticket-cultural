import type { AuthenticatedUser } from '../../../common/crud/crud.types';
import { PublicadorDeMapa } from '../../../common/events/publicador-de-mapa.service';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import type { TransacaoPort } from '../../../common/transaction/transacao.port';
import type { AuditoriaPort } from '../../../common/audit/application/ports/auditoria.port';
import type {
  AssentoEmissaoPort,
  AssentoEmissaoRegistro,
} from '../../../assentos/application/ports/assento-emissao.port';
import { EmitirIngresso } from './emitir-ingresso.use-case';
import type { EmitirIngressoDto } from '../../dto/emitir-ingresso.dto';
import { Ingresso } from '../../entities/ingresso.entity';
import type { EventoPort, EventoResumo } from '../ports/evento.port';
import type {
  DependenteResumo,
  EspectadorPort,
  EspectadorResumo,
} from '../ports/espectador.port';
import type { IngressoRepositorioPort } from '../ports/ingresso-repositorio.port';
import type { IngressoAssentoRepositorioPort } from '../ports/ingresso-assento-repositorio.port';
import type { IngressoDependenteRepositorioPort } from '../ports/ingresso-dependente-repositorio.port';
import type { NumeracaoIngressoPort } from '../ports/numeracao-ingresso.port';
import type { RelogioPort } from '../ports/relogio.port';

const AGORA = new Date('2026-12-08T18:00:00.000Z');
const USUARIO: AuthenticatedUser = {
  id: 99,
  email: 'operador@uec.br',
  nome: 'Operador',
};

function criarEvento(): EventoResumo {
  return {
    id: 'evento-1',
    titulo: 'Concerto de Inverno',
    inicio: new Date('2026-12-08T20:00:00.000Z'),
    fim: new Date('2026-12-08T22:00:00.000Z'),
    antecedenciaEmissaoHoras: 24,
    toleranciaEmissaoMinutos: 15,
    status: 'NAO_INICIADO',
  };
}

function criarDependente(
  id: number,
  nome: string,
  nascimento: string,
  necessidade: DependenteResumo['necessidade'] = null,
): DependenteResumo {
  return {
    id,
    nome,
    dataNascimento: new Date(nascimento),
    grauParentesco: 'Filho',
    necessidade,
  };
}

function criarEspectador(): EspectadorResumo {
  return {
    id: 1,
    nome: 'Maria Souza',
    cpf: '52998224725',
    dataNascimento: new Date('1990-05-10T00:00:00.000Z'),
    ativo: true,
    necessidade: null,
    dependentes: [
      criarDependente(1, 'João Souza', '2015-03-12T00:00:00.000Z'),
      criarDependente(
        2,
        'Ana Souza',
        '2017-08-20T00:00:00.000Z',
        'CADEIRANTE',
      ),
    ],
  };
}

function criarAssentos(): AssentoEmissaoRegistro[] {
  return [
    {
      id: 'a1',
      fila: 'A',
      numero: 1,
      tipo: 'SIMPLES',
      preferencial: false,
      bloqueado: false,
      ocupado: false,
    },
    {
      id: 'a2',
      fila: 'A',
      numero: 2,
      tipo: 'SIMPLES',
      preferencial: false,
      bloqueado: false,
      ocupado: false,
    },
    {
      id: 'c1',
      fila: 'C',
      numero: 1,
      tipo: 'CADEIRANTE',
      preferencial: false,
      bloqueado: false,
      ocupado: false,
    },
    {
      id: 'd1',
      fila: 'D',
      numero: 1,
      tipo: 'DUPLO',
      preferencial: false,
      bloqueado: false,
      ocupado: false,
    },
  ];
}

function criarDto(
  assentos: EmitirIngressoDto['assentos'],
): EmitirIngressoDto {
  return {
    eventoId: 'evento-1',
    espectadorId: 1,
    assentos,
  };
}

interface Cenario {
  useCase: EmitirIngresso;
  eventos: { buscar: jest.Mock };
  espectadores: { buscarPorId: jest.Mock };
  assentos: { carregarParaEmissao: jest.Mock };
  ingressos: {
    criar: jest.Mock;
    buscarValidoPorTitular: jest.Mock;
    buscarDependentesEmIngressosValidos: jest.Mock;
    buscarComRelacoes: jest.Mock;
  };
  ingressosAssentos: { criar: jest.Mock };
  ingressosDependentes: { criar: jest.Mock };
  numeracao: { proximoNumero: jest.Mock };
  auditoria: { registrar: jest.Mock };
  publicador: { publicar: jest.Mock };
  managerQuery: jest.Mock;
  ingressoSalvo: Ingresso;
}

function criarCenario(
  opcoes: {
    evento?: EventoResumo | null;
    espectador?: EspectadorResumo | null;
    assentos?: AssentoEmissaoRegistro[];
  } = {},
): Cenario {
  const ingressoSalvo = Object.assign(new Ingresso(), {
    id: 10,
    numero: '2026-000001',
    status: 'VALIDO',
  });

  const eventos = {
    buscar: jest.fn().mockResolvedValue(
      opcoes.evento === undefined ? criarEvento() : opcoes.evento,
    ),
  };
  const espectadores = {
    buscarPorId: jest.fn().mockResolvedValue(
      opcoes.espectador === undefined
        ? criarEspectador()
        : opcoes.espectador,
    ),
  };
  const assentosDisponiveis = opcoes.assentos ?? criarAssentos();
  const assentos = {
    carregarParaEmissao: jest
      .fn()
      .mockImplementation((_eventoId: string, ids: string[]) =>
        Promise.resolve(
          assentosDisponiveis.filter((assento) =>
            ids.includes(assento.id),
          ),
        ),
      ),
  };
  const ingressos = {
    criar: jest.fn().mockResolvedValue(ingressoSalvo),
    buscarValidoPorTitular: jest.fn().mockResolvedValue(null),
    buscarDependentesEmIngressosValidos: jest.fn().mockResolvedValue([]),
    buscarComRelacoes: jest.fn().mockResolvedValue(ingressoSalvo),
  };
  const ingressosAssentos = { criar: jest.fn().mockResolvedValue({ id: 1 }) };
  const ingressosDependentes = {
    criar: jest
      .fn()
      .mockImplementation((dados: { dependenteId: number }) =>
        Promise.resolve({ id: 50 + dados.dependenteId, ...dados }),
      ),
  };
  const numeracao = {
    proximoNumero: jest.fn().mockResolvedValue('2026-000001'),
  };
  const auditoria = { registrar: jest.fn().mockResolvedValue(undefined) };
  const managerQuery = jest.fn().mockResolvedValue(undefined);
  const transacaoContext = {
    atual: jest.fn().mockReturnValue({
      connection: { options: { type: 'postgres' } },
      query: managerQuery,
    }),
  };
  const transacao = {
    executar: jest.fn((fn: () => Promise<unknown>) => fn()),
  };
  const publicador = { publicar: jest.fn() };

  const useCase = new EmitirIngresso(
    eventos as unknown as EventoPort,
    espectadores as unknown as EspectadorPort,
    assentos as unknown as AssentoEmissaoPort,
    ingressos as unknown as IngressoRepositorioPort,
    ingressosAssentos as unknown as IngressoAssentoRepositorioPort,
    ingressosDependentes as unknown as IngressoDependenteRepositorioPort,
    numeracao as unknown as NumeracaoIngressoPort,
    { agora: () => AGORA } as unknown as RelogioPort,
    auditoria as unknown as AuditoriaPort,
    transacao as unknown as TransacaoPort,
    transacaoContext as unknown as TransacaoContext,
    publicador as unknown as PublicadorDeMapa,
  );

  return {
    useCase,
    eventos,
    espectadores,
    assentos,
    ingressos,
    ingressosAssentos,
    ingressosDependentes,
    numeracao,
    auditoria,
    publicador,
    managerQuery,
    ingressoSalvo,
  };
}

describe('EmitirIngresso', () => {
  it('emite um ingresso com titular, dependente e assentos', async () => {
    const cenario = criarCenario();
    const dto = criarDto([
      { assentoId: 'a1' },
      { assentoId: 'a2', dependenteId: 1 },
    ]);

    const resultado = await cenario.useCase.executar(dto, USUARIO);

    expect(resultado.id).toBe(10);
    expect(cenario.assentos.carregarParaEmissao).toHaveBeenCalledWith(
      'evento-1',
      ['a1', 'a2'],
    );
    expect(cenario.numeracao.proximoNumero).toHaveBeenCalledWith(2026);
    expect(cenario.ingressos.criar).toHaveBeenCalledWith(
      expect.objectContaining({
        numero: '2026-000001',
        espectadorId: 1,
        titularNome: 'Maria Souza',
        titularCpf: '52998224725',
        status: 'VALIDO',
        viasImpressas: 1,
      }),
    );
    expect(cenario.ingressosDependentes.criar).toHaveBeenCalledWith(
      expect.objectContaining({ dependenteId: 1, dependenteNome: 'João Souza' }),
    );
    expect(cenario.ingressosAssentos.criar).toHaveBeenCalledTimes(2);
    expect(cenario.ingressosAssentos.criar).toHaveBeenCalledWith(
      expect.objectContaining({
        assentoId: 'a1',
        assentoIdentificacao: 'A1',
        ingressoDependenteId: null,
        status: 'VALIDO',
      }),
    );
    expect(cenario.ingressosAssentos.criar).toHaveBeenCalledWith(
      expect.objectContaining({
        assentoId: 'a2',
        assentoIdentificacao: 'A2',
        ingressoDependenteId: 51,
      }),
    );
    expect(cenario.auditoria.registrar).toHaveBeenCalledWith(
      expect.objectContaining({ acao: 'EMITIR_INGRESSO' }),
    );
    expect(cenario.publicador.publicar).toHaveBeenCalled();
    expect(cenario.managerQuery).toHaveBeenCalledWith(
      `SET LOCAL lock_timeout = '3s'`,
    );
  });

  it('rejeita evento inexistente e evento fora da janela', async () => {
    await expect(
      criarCenario({ evento: null }).useCase.executar(
        criarDto([{ assentoId: 'a1' }]),
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_EVENT_UNAVAILABLE' });

    const foraDaJanela = {
      ...criarEvento(),
      inicio: new Date('2026-12-09T20:00:00.000Z'),
      fim: new Date('2026-12-09T22:00:00.000Z'),
    };
    await expect(
      criarCenario({ evento: foraDaJanela }).useCase.executar(
        criarDto([{ assentoId: 'a1' }]),
        USUARIO,
      ),
    ).rejects.toMatchObject({
      code: 'TICKET_OUTSIDE_EMISSION_WINDOW',
    });
  });

  it('rejeita espectador inexistente e inativo', async () => {
    await expect(
      criarCenario({ espectador: null }).useCase.executar(
        criarDto([{ assentoId: 'a1' }]),
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_SPECTATOR_INVALID' });

    await expect(
      criarCenario({
        espectador: { ...criarEspectador(), ativo: false },
      }).useCase.executar(criarDto([{ assentoId: 'a1' }]), USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_SPECTATOR_INVALID' });
  });

  it('rejeita mais de 5 assentos e assentos duplicados', async () => {
    const seisAssentos = Array.from({ length: 6 }, (_, indice) => ({
      assentoId: `a${indice + 1}`,
    }));
    await expect(
      criarCenario().useCase.executar(criarDto(seisAssentos), USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_SEAT_LIMIT' });

    await expect(
      criarCenario().useCase.executar(
        criarDto([{ assentoId: 'a1' }, { assentoId: 'a1' }]),
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_DEPENDENT_INVALID' });
  });

  it('rejeita dependente sem assento ou com dois assentos', async () => {
    await expect(
      criarCenario().useCase.executar(
        criarDto([{ assentoId: 'a1', dependenteId: 1 }]),
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_DEPENDENT_INVALID' });

    await expect(
      criarCenario().useCase.executar(
        criarDto([
          { assentoId: 'a1' },
          { assentoId: 'a2', dependenteId: 1 },
          { assentoId: 'a2', dependenteId: 1 },
        ]),
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_DEPENDENT_INVALID' });
  });

  it('rejeita dependente que não pertence ao titular', async () => {
    await expect(
      criarCenario().useCase.executar(
        criarDto([
          { assentoId: 'a1' },
          { assentoId: 'a2', dependenteId: 99 },
        ]),
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_DEPENDENT_INVALID' });
  });

  it('rejeita assento bloqueado, ocupado e tipo incompatível', async () => {
    const bloqueado = criarCenario();
    bloqueado.assentos.carregarParaEmissao.mockResolvedValue([
      { ...criarAssentos()[0], bloqueado: true },
    ]);
    await expect(
      bloqueado.useCase.executar(criarDto([{ assentoId: 'a1' }]), USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_SEAT_BLOCKED' });

    const ocupado = criarCenario();
    ocupado.assentos.carregarParaEmissao.mockResolvedValue([
      { ...criarAssentos()[0], ocupado: true },
    ]);
    await expect(
      ocupado.useCase.executar(criarDto([{ assentoId: 'a1' }]), USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_SEAT_UNAVAILABLE' });

    await expect(
      criarCenario().useCase.executar(
        criarDto([{ assentoId: 'c1' }]),
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_SEAT_TYPE_INCOMPATIBLE' });

    await expect(
      criarCenario().useCase.executar(
        criarDto([
          { assentoId: 'a1' },
          { assentoId: 'd1', dependenteId: 1 },
        ]),
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_SEAT_TYPE_INCOMPATIBLE' });
  });

  it('rejeita titular e dependente já com ingresso válido', async () => {
    const titular = criarCenario();
    titular.ingressos.buscarValidoPorTitular.mockResolvedValue({
      id: 1,
    });
    await expect(
      titular.useCase.executar(criarDto([{ assentoId: 'a1' }]), USUARIO),
    ).rejects.toMatchObject({
      code: 'TICKET_TITULAR_ALREADY_HAS_TICKET',
    });

    const dependente = criarCenario();
    dependente.ingressos.buscarDependentesEmIngressosValidos.mockResolvedValue(
      [1],
    );
    await expect(
      dependente.useCase.executar(
        criarDto([
          { assentoId: 'a1' },
          { assentoId: 'a2', dependenteId: 1 },
        ]),
        USUARIO,
      ),
    ).rejects.toMatchObject({
      code: 'TICKET_DEPENDENT_ALREADY_HAS_TICKET',
    });
  });

  it('não publica o mapa quando a transação falha', async () => {
    const cenario = criarCenario();
    cenario.ingressos.criar.mockRejectedValue(
      new BusinessException('falha', 'TICKET_NOT_FOUND', 500),
    );

    await expect(
      cenario.useCase.executar(criarDto([{ assentoId: 'a1' }]), USUARIO),
    ).rejects.toMatchObject({ code: 'TICKET_NOT_FOUND' });
    expect(cenario.publicador.publicar).not.toHaveBeenCalled();
    expect(cenario.auditoria.registrar).not.toHaveBeenCalled();
  });
});

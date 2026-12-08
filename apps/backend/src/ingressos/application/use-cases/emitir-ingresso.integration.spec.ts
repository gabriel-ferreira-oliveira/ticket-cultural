import { DataSource } from 'typeorm';
import { postgresTestOptions } from '../../../database/testing/postgres-test-data-source';
import { Assento } from '../../../assentos/entities/assento.entity';
import { BloqueioAssento } from '../../../assentos/entities/bloqueio-assento.entity';
import { TypeOrmAssentoRepositorioAdapter } from '../../../assentos/infrastructure/adapters/typeorm-assento-repositorio.adapter';
import { TypeOrmBloqueioAssentoRepositorioAdapter } from '../../../assentos/infrastructure/adapters/typeorm-bloqueio-assento-repositorio.adapter';
import { AssentoEmissaoAdapter } from '../../../assentos/infrastructure/adapters/assento-emissao.adapter';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import { TypeOrmTransacaoAdapter } from '../../../common/transaction/typeorm-transacao.adapter';
import type { AuthenticatedUser } from '../../../common/crud/crud.types';
import { PublicadorDeMapa } from '../../../common/events/publicador-de-mapa.service';
import type { AuditoriaPort } from '../../../common/audit/application/ports/auditoria.port';
import { Ingresso } from '../../entities/ingresso.entity';
import { IngressoAssento } from '../../entities/ingresso-assento.entity';
import { IngressoDependente } from '../../entities/ingresso-dependente.entity';
import { TypeOrmIngressoRepositorioAdapter } from '../../infrastructure/adapters/typeorm-ingresso-repositorio.adapter';
import { TypeOrmIngressoAssentoRepositorioAdapter } from '../../infrastructure/adapters/typeorm-ingresso-assento-repositorio.adapter';
import { TypeOrmIngressoDependenteRepositorioAdapter } from '../../infrastructure/adapters/typeorm-ingresso-dependente-repositorio.adapter';
import { TypeOrmIngressoConsultaAdapter } from '../../infrastructure/adapters/typeorm-ingresso-consulta.adapter';
import type { EventoPort, EventoResumo } from '../ports/evento.port';
import type {
  EspectadorPort,
  EspectadorResumo,
} from '../ports/espectador.port';
import type { NumeracaoIngressoPort } from '../ports/numeracao-ingresso.port';
import type { RelogioPort } from '../ports/relogio.port';
import { EmitirIngresso } from './emitir-ingresso.use-case';
import type { EmitirIngressoDto } from '../../dto/emitir-ingresso.dto';

const descreverPostgres =
  process.env.POSTGRES_TEST === '1' ? describe : describe.skip;

const AGORA = new Date('2026-12-08T18:00:00.000Z');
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

descreverPostgres('Emissão concorrente no PostgreSQL', () => {
  let dataSource: DataSource;
  let assento: Assento;
  let useCase: EmitirIngresso;
  const numeracao = { proximoNumero: jest.fn() };
  const publicador = { publicar: jest.fn() };
  const auditoria = { registrar: jest.fn() };

  beforeAll(async () => {
    dataSource = new DataSource(
      postgresTestOptions([
        Assento,
        BloqueioAssento,
        Ingresso,
        IngressoAssento,
        IngressoDependente,
      ]),
    );
    await dataSource.initialize();

    assento = await dataSource.getRepository(Assento).save(
      dataSource.getRepository(Assento).create({
        fila: 'A',
        numero: 1,
        tipo: 'SIMPLES',
        preferencial: false,
      }),
    );

    const contexto = new TransacaoContext();
    const transacao = new TypeOrmTransacaoAdapter(dataSource, contexto);
    const assentosRepositorio = new TypeOrmAssentoRepositorioAdapter(
      dataSource.getRepository(Assento),
      contexto,
    );
    const bloqueiosRepositorio =
      new TypeOrmBloqueioAssentoRepositorioAdapter(
        dataSource.getRepository(BloqueioAssento),
        contexto,
      );
    const ingressosConsulta = new TypeOrmIngressoConsultaAdapter(
      dataSource.getRepository(IngressoAssento),
      contexto,
    );
    const assentoEmissao = new AssentoEmissaoAdapter(
      assentosRepositorio,
      bloqueiosRepositorio,
      ingressosConsulta,
    );
    const ingressosRepositorio = new TypeOrmIngressoRepositorioAdapter(
      dataSource.getRepository(Ingresso),
      contexto,
    );
    const ingressosAssentos =
      new TypeOrmIngressoAssentoRepositorioAdapter(
        dataSource.getRepository(IngressoAssento),
        contexto,
      );
    const ingressosDependentes =
      new TypeOrmIngressoDependenteRepositorioAdapter(
        dataSource.getRepository(IngressoDependente),
        contexto,
      );

    const eventos: EventoPort = {
      buscar: jest.fn().mockResolvedValue(evento),
      listarDisponiveis: jest.fn().mockResolvedValue([evento]),
    };
    const espectadores: EspectadorPort = {
      buscarPorCpfOuNome: jest.fn().mockResolvedValue([]),
      buscarPorId: jest.fn((id: number) => {
        const espectador: EspectadorResumo = {
          id,
          nome: `Espectador ${id}`,
          cpf: id === 1 ? '52998224725' : '98765432100',
          dataNascimento: new Date('1990-01-01T00:00:00.000Z'),
          ativo: true,
          necessidade: null,
          dependentes: [],
        };
        return Promise.resolve(espectador);
      }),
      criarRapido: jest.fn(),
      adicionarDependente: jest.fn(),
    };

    useCase = new EmitirIngresso(
      eventos,
      espectadores,
      assentoEmissao,
      ingressosRepositorio,
      ingressosAssentos,
      ingressosDependentes,
      numeracao as unknown as NumeracaoIngressoPort,
      { agora: () => AGORA } as unknown as RelogioPort,
      auditoria as unknown as AuditoriaPort,
      transacao,
      contexto,
      publicador as unknown as PublicadorDeMapa,
    );
  });

  beforeEach(async () => {
    await dataSource
      .createQueryBuilder()
      .delete()
      .from(IngressoAssento)
      .execute();
    await dataSource
      .createQueryBuilder()
      .delete()
      .from(IngressoDependente)
      .execute();
    await dataSource.createQueryBuilder().delete().from(Ingresso).execute();
    await dataSource
      .createQueryBuilder()
      .delete()
      .from(BloqueioAssento)
      .execute();

    let contador = 0;
    numeracao.proximoNumero.mockReset();
    numeracao.proximoNumero.mockImplementation(async () => {
      contador += 1;
      return `2026-${String(contador).padStart(6, '0')}`;
    });
    publicador.publicar.mockReset();
    auditoria.registrar.mockReset();
    auditoria.registrar.mockResolvedValue(undefined);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  function dto(espectadorId: number): EmitirIngressoDto {
    return {
      eventoId: evento.id,
      espectadorId,
      assentos: [{ assentoId: assento.id }],
    };
  }

  it('permite apenas uma das duas emissões simultâneas no mesmo assento', async () => {
    const resultados = await Promise.allSettled([
      useCase.executar(dto(1), USUARIO),
      useCase.executar(dto(2), USUARIO),
    ]);

    const sucessos = resultados.filter(
      (resultado) => resultado.status === 'fulfilled',
    );
    const falhas = resultados.filter(
      (resultado) => resultado.status === 'rejected',
    );

    expect(sucessos).toHaveLength(1);
    expect(falhas).toHaveLength(1);
    expect((falhas[0] as PromiseRejectedResult).reason).toMatchObject({
      code: 'TICKET_SEAT_UNAVAILABLE',
    });

    await expect(dataSource.getRepository(Ingresso).count()).resolves.toBe(1);
    await expect(
      dataSource.getRepository(IngressoAssento).count(),
    ).resolves.toBe(1);
    expect(publicador.publicar).toHaveBeenCalledTimes(1);
    expect(auditoria.registrar).toHaveBeenCalledTimes(1);
  });

  it('faz rollback quando o assento está bloqueado', async () => {
    await dataSource.getRepository(BloqueioAssento).save(
      dataSource.getRepository(BloqueioAssento).create({
        assentoId: assento.id,
        eventoId: null,
        motivo: 'MANUTENCAO',
        abrangencia: 'TODOS',
        observacao: null,
        usuarioId: 1,
        bloqueadoEm: new Date(),
        desbloqueadoEm: null,
        usuarioDesbloqueioId: null,
      }),
    );

    await expect(useCase.executar(dto(1), USUARIO)).rejects.toMatchObject({
      code: 'TICKET_SEAT_BLOCKED',
    });

    await expect(dataSource.getRepository(Ingresso).count()).resolves.toBe(0);
    await expect(
      dataSource.getRepository(IngressoAssento).count(),
    ).resolves.toBe(0);
    expect(publicador.publicar).not.toHaveBeenCalled();
    expect(auditoria.registrar).not.toHaveBeenCalled();
  });
});

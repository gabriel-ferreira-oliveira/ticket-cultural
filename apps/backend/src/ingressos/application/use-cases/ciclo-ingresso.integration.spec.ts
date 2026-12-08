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
import type { PerfilUsuarioPort } from '../ports/perfil-usuario.port';
import type { RelogioPort } from '../ports/relogio.port';
import { CancelarIngresso } from './cancelar-ingresso.use-case';
import { EmitirIngresso } from './emitir-ingresso.use-case';
import { ObterComprovante } from './obter-comprovante.use-case';
import { ReimprimirIngresso } from './reimprimir-ingresso.use-case';
import { TrocarAssento } from './trocar-assento.use-case';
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

const espectador: EspectadorResumo = {
  id: 1,
  nome: 'Maria Souza',
  cpf: '52998224725',
  dataNascimento: new Date('1990-01-01T00:00:00.000Z'),
  ativo: true,
  necessidade: null,
  dependentes: [],
};

descreverPostgres('Ciclo de vida do ingresso no PostgreSQL', () => {
  let dataSource: DataSource;
  let assentoA1: Assento;
  let assentoA2: Assento;
  let assentoA3: Assento;
  let emitir: EmitirIngresso;
  let reimprimir: ReimprimirIngresso;
  let cancelar: CancelarIngresso;
  let trocar: TrocarAssento;
  let assentoEmissao: AssentoEmissaoAdapter;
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

    async function garantirAssento(
      fila: string,
      numero: number,
    ): Promise<Assento> {
      const repositorio = dataSource.getRepository(Assento);
      const existente = await repositorio.findOne({
        where: { fila, numero },
      });
      if (existente) {
        return existente;
      }
      return repositorio.save(
        repositorio.create({
          fila,
          numero,
          tipo: 'SIMPLES',
          preferencial: false,
        }),
      );
    }

    assentoA1 = await garantirAssento('A', 1);
    assentoA2 = await garantirAssento('A', 2);
    assentoA3 = await garantirAssento('A', 3);

    const contexto = new TransacaoContext();
    const transacao = new TypeOrmTransacaoAdapter(dataSource, contexto);
    const assentosRepositorio = new TypeOrmAssentoRepositorioAdapter(
      dataSource.getRepository(Assento),
      contexto,
    );
    const bloqueiosRepositorio = new TypeOrmBloqueioAssentoRepositorioAdapter(
      dataSource.getRepository(BloqueioAssento),
      contexto,
    );
    const ingressosConsulta = new TypeOrmIngressoConsultaAdapter(
      dataSource.getRepository(IngressoAssento),
      contexto,
    );
    assentoEmissao = new AssentoEmissaoAdapter(
      assentosRepositorio,
      bloqueiosRepositorio,
      ingressosConsulta,
    );
    const ingressosRepositorio = new TypeOrmIngressoRepositorioAdapter(
      dataSource.getRepository(Ingresso),
      contexto,
    );
    const ingressosAssentos = new TypeOrmIngressoAssentoRepositorioAdapter(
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
      buscarPorCpfOuNome: jest.fn().mockResolvedValue([espectador]),
      buscarPorId: jest.fn().mockResolvedValue(espectador),
      criarRapido: jest.fn(),
      adicionarDependente: jest.fn(),
    };
    const perfis: PerfilUsuarioPort = {
      obterPerfil: jest.fn().mockResolvedValue(2),
    };
    const relogio: RelogioPort = { agora: () => AGORA };

    emitir = new EmitirIngresso(
      eventos,
      espectadores,
      assentoEmissao,
      ingressosRepositorio,
      ingressosAssentos,
      ingressosDependentes,
      numeracao,
      relogio,
      auditoria,
      transacao,
      contexto,
      publicador as unknown as PublicadorDeMapa,
    );
    const comprovante = new ObterComprovante(ingressosRepositorio);
    reimprimir = new ReimprimirIngresso(
      ingressosRepositorio,
      eventos,
      relogio,
      auditoria,
      transacao,
      comprovante,
    );
    cancelar = new CancelarIngresso(
      ingressosRepositorio,
      ingressosAssentos,
      eventos,
      perfis,
      relogio,
      auditoria,
      transacao,
      publicador as unknown as PublicadorDeMapa,
    );
    trocar = new TrocarAssento(
      ingressosRepositorio,
      ingressosAssentos,
      ingressosDependentes,
      assentoEmissao,
      espectadores,
      eventos,
      perfis,
      relogio,
      auditoria,
      transacao,
      numeracao,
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

    let contador = 0;
    numeracao.proximoNumero.mockReset();
    numeracao.proximoNumero.mockImplementation(() => {
      contador += 1;
      return Promise.resolve(`2026-${String(contador).padStart(6, '0')}`);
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

  function dto(assentoId: string): EmitirIngressoDto {
    return {
      eventoId: EVENTO_ID,
      espectadorId: 1,
      assentos: [{ assentoId }],
    };
  }

  it('cancelamento libera o assento e bloqueia novo cancelamento', async () => {
    const ingresso = await emitir.executar(dto(assentoA1.id), USUARIO);

    let mapa = await assentoEmissao.carregarParaEmissao(EVENTO_ID, [
      assentoA1.id,
    ]);
    expect(mapa[0].ocupado).toBe(true);

    const cancelado = await cancelar.executar(
      ingresso.id,
      { motivo: 'Desistência', version: 1 },
      USUARIO,
    );
    expect(cancelado.status).toBe('CANCELADO');

    mapa = await assentoEmissao.carregarParaEmissao(EVENTO_ID, [assentoA1.id]);
    expect(mapa[0].ocupado).toBe(false);

    await expect(
      cancelar.executar(
        ingresso.id,
        { motivo: 'Desistência', version: 2 },
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'TICKET_ALREADY_CANCELLED' });
  });

  it('reimpressão incrementa a via e rejeita versão desatualizada', async () => {
    const ingresso = await emitir.executar(dto(assentoA1.id), USUARIO);

    const primeira = await reimprimir.executar(
      ingresso.id,
      { motivo: 'PERDA_DANO', version: 1 },
      USUARIO,
    );
    expect(primeira.viasImpressas).toBe(2);
    expect(primeira.substituiViaAnterior).toBe(true);

    await expect(
      reimprimir.executar(
        ingresso.id,
        { motivo: 'FALHA_IMPRESSAO', version: 1 },
        USUARIO,
      ),
    ).rejects.toMatchObject({ code: 'OPTIMISTIC_LOCK_CONFLICT' });

    const terceira = await reimprimir.executar(
      ingresso.id,
      { motivo: 'VIA_ERRADA', version: 2 },
      USUARIO,
    );
    expect(terceira.viasImpressas).toBe(3);
  });

  it('troca cancela o antigo, ocupa os novos e libera os assentos antigos', async () => {
    const antigo = await emitir.executar(dto(assentoA1.id), USUARIO);

    const novo = await trocar.executar(
      antigo.id,
      { assentos: [{ assentoId: assentoA2.id }], version: 1 },
      USUARIO,
    );

    expect(novo.id).not.toBe(antigo.id);
    expect(novo.ingressoOrigemId).toBe(antigo.id);
    expect(novo.status).toBe('VALIDO');
    expect(novo.numero).toBe('2026-000002');

    const mapa = await assentoEmissao.carregarParaEmissao(EVENTO_ID, [
      assentoA1.id,
      assentoA2.id,
      assentoA3.id,
    ]);
    const porId = new Map(mapa.map((item) => [item.id, item]));
    expect(porId.get(assentoA1.id)?.ocupado).toBe(false);
    expect(porId.get(assentoA2.id)?.ocupado).toBe(true);
    expect(porId.get(assentoA3.id)?.ocupado).toBe(false);

    const antigoAtualizado = await dataSource
      .getRepository(Ingresso)
      .findOneByOrFail({ id: antigo.id });
    expect(antigoAtualizado.status).toBe('CANCELADO');
  });
});

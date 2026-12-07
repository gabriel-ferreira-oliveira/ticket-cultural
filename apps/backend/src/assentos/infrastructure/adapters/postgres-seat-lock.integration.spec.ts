import { join } from 'path';
import { DataSource, DataSourceOptions, In, IsNull } from 'typeorm';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import { TypeOrmTransacaoAdapter } from '../../../common/transaction/typeorm-transacao.adapter';
import { AuditoriaPort } from '../../../common/audit/application/ports/auditoria.port';
import { BloqueioJaExisteError } from '../../domain/errors/bloqueio-ja-existe.error';
import { BloquearAssentos } from '../../application/use-cases/bloquear-assentos.use-case';
import { EventoConsultaPort } from '../../application/ports/evento-consulta.port';
import { IngressoConsultaPort } from '../../application/ports/ingresso-consulta.port';
import { RelogioPort } from '../../application/ports/relogio.port';
import { Assento } from '../../entities/assento.entity';
import { BloqueioAssento } from '../../entities/bloqueio-assento.entity';
import { TypeOrmAssentoRepositorioAdapter } from './typeorm-assento-repositorio.adapter';
import { TypeOrmBloqueioAssentoRepositorioAdapter } from './typeorm-bloqueio-assento-repositorio.adapter';

const descreverPostgres =
  process.env.POSTGRES_TEST === '1' ? describe : describe.skip;

const EVENTO_ID = '00000000-0000-4000-8000-000000000001';
const USUARIO_1 = '00000000-0000-4000-8000-000000000002';
const USUARIO_2 = '00000000-0000-4000-8000-000000000003';

class EventoFuturo implements EventoConsultaPort {
  buscarEvento(): Promise<{ id: string; inicio: Date }> {
    return Promise.resolve({
      id: EVENTO_ID,
      inicio: new Date(Date.now() + 86_400_000),
    });
  }

  listarEventosFuturos(): Promise<{ id: string; inicio: Date }[]> {
    return Promise.resolve([]);
  }
}

class SemIngressos implements IngressoConsultaPort {
  buscarAssentosComIngresso(): Promise<Set<string>> {
    return Promise.resolve(new Set());
  }

  buscarAssentosComIngressoFuturo(): Promise<Set<string>> {
    return Promise.resolve(new Set());
  }

  buscarAssentosComIngressoValidoNoEscopo(): Promise<Set<string>> {
    return Promise.resolve(new Set());
  }
}

class RelogioAtual implements RelogioPort {
  agora(): Date {
    return new Date();
  }
}

class AuditoriaVazia implements AuditoriaPort {
  registrar(): Promise<void> {
    return Promise.resolve();
  }
}

descreverPostgres('Bloqueio concorrente no PostgreSQL', () => {
  let dataSource: DataSource;
  let assentoId: string;

  beforeEach(async () => {
    const options: DataSourceOptions = {
      type: 'postgres',
      host: process.env.DB_HOST ?? '127.0.0.1',
      port: Number(process.env.DB_PORT ?? 5433),
      username: process.env.DB_USER ?? 'postgres',
      password: process.env.DB_PASSWORD ?? '',
      database: process.env.DB_NAME_TEST ?? 'ticket_cultural_test',
      entities: [Assento, BloqueioAssento],
      migrations: [
        join(__dirname, '../../../database/migrations-postgres', '*{.ts,.js}'),
      ],
      migrationsRun: true,
      synchronize: false,
      logging: ['error', 'warn', 'migration'],
    };
    dataSource = new DataSource(options);
    await dataSource.initialize();
    await dataSource.query(
      `DELETE FROM bloqueios_assento WHERE "assentoId" IN (SELECT id FROM assentos WHERE fila = 'Z')`,
    );
    await dataSource.query(`DELETE FROM assentos WHERE fila = 'Z'`);

    const repositorio = new TypeOrmAssentoRepositorioAdapter(
      dataSource.getRepository(Assento),
      new TransacaoContext(),
    );
    const assento = await repositorio.criar({
      fila: 'Z',
      numero: 1,
      tipo: 'SIMPLES',
      preferencial: false,
      ultimoUsuarioId: null,
    });
    assentoId = assento.id;
  });

  afterEach(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.getRepository(BloqueioAssento).delete({
        assentoId: In([assentoId]),
      });
      await dataSource.getRepository(Assento).delete({ id: assentoId });
      await dataSource.destroy();
    }
  });

  it('permite apenas um bloqueio simultâneo para o mesmo assento', async () => {
    const contexto = new TransacaoContext();
    const transacao = new TypeOrmTransacaoAdapter(dataSource, contexto);
    const assentos = new TypeOrmAssentoRepositorioAdapter(
      dataSource.getRepository(Assento),
      contexto,
    );
    const bloqueios = new TypeOrmBloqueioAssentoRepositorioAdapter(
      dataSource.getRepository(BloqueioAssento),
      contexto,
    );
    const bloquear = new BloquearAssentos(
      assentos,
      bloqueios,
      new EventoFuturo(),
      new SemIngressos(),
      new RelogioAtual(),
      new AuditoriaVazia(),
      transacao,
    );

    const dto = {
      assentoIds: [assentoId],
      motivo: 'MANUTENCAO' as const,
      abrangencia: 'EVENTO' as const,
      eventoId: EVENTO_ID,
    };

    const resultados = await Promise.allSettled([
      bloquear.executar(dto, USUARIO_1),
      bloquear.executar(dto, USUARIO_2),
    ]);

    expect(
      resultados.filter((item) => item.status === 'fulfilled'),
    ).toHaveLength(1);
    const rejeitado = resultados.find((item) => item.status === 'rejected');
    expect(rejeitado?.status).toBe('rejected');
    if (rejeitado?.status === 'rejected') {
      expect(rejeitado.reason).toBeInstanceOf(BloqueioJaExisteError);
    }

    const ativos = await dataSource.getRepository(BloqueioAssento).count({
      where: { assentoId, desbloqueadoEm: IsNull() },
    });
    expect(ativos).toBe(1);
  });
});

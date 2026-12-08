import { DataSource } from 'typeorm';
import { postgresTestOptions } from '../../../database/testing/postgres-test-data-source';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import { Assento } from '../../../assentos/entities/assento.entity';
import { Ingresso } from '../../entities/ingresso.entity';
import { IngressoAssento } from '../../entities/ingresso-assento.entity';
import { IngressoDependente } from '../../entities/ingresso-dependente.entity';
import { TypeOrmIngressoConsultaAdapter } from './typeorm-ingresso-consulta.adapter';

describe('TypeOrmIngressoConsultaAdapter', () => {
  let dataSource: DataSource;
  let adapter: TypeOrmIngressoConsultaAdapter;
  let assentoA1: Assento;
  let assentoA2: Assento;

  beforeAll(async () => {
    dataSource = new DataSource(
      postgresTestOptions([
        Assento,
        Ingresso,
        IngressoAssento,
        IngressoDependente,
      ]),
    );
    await dataSource.initialize();
    adapter = new TypeOrmIngressoConsultaAdapter(
      dataSource.getRepository(IngressoAssento),
      new TransacaoContext(),
    );

    assentoA1 = await dataSource.getRepository(Assento).save(
      dataSource.getRepository(Assento).create({
        fila: 'A',
        numero: 1,
        tipo: 'SIMPLES',
        preferencial: false,
      }),
    );
    assentoA2 = await dataSource.getRepository(Assento).save(
      dataSource.getRepository(Assento).create({
        fila: 'A',
        numero: 2,
        tipo: 'SIMPLES',
        preferencial: false,
      }),
    );

    const ingressoA1 = await dataSource.getRepository(Ingresso).save(
      criarIngresso('2026-000001', 'evento-1', 1),
    );
    const ingressoA2 = await dataSource.getRepository(Ingresso).save(
      criarIngresso('2026-000002', 'evento-2', 2),
    );
    const ingressoCancelado = await dataSource
      .getRepository(Ingresso)
      .save(
        criarIngresso(
          '2026-000003',
          'evento-3',
          3,
          'CANCELADO',
        ),
      );

    await salvarAssento(ingressoA1, assentoA1, 'VALIDO');
    await salvarAssento(ingressoA2, assentoA2, 'VALIDO');
    await salvarAssento(ingressoCancelado, assentoA1, 'CANCELADO');

    function criarIngresso(
      numero: string,
      eventoId: string,
      espectadorId: number,
      status: 'VALIDO' | 'CANCELADO' = 'VALIDO',
    ): Ingresso {
      return dataSource.getRepository(Ingresso).create({
        eventoId,
        eventoTitulo: 'Concerto de Inverno',
        eventoInicio: new Date('2030-01-10T20:00:00.000Z'),
        eventoFim: new Date('2030-01-10T22:00:00.000Z'),
        espectadorId,
        titularNome: 'Maria Souza',
        titularCpf: '52998224725',
        numero,
        status,
        emitidoEm: new Date('2026-12-08T18:00:00.000Z'),
        usuarioEmissorId: 1,
        viasImpressas: 1,
      });
    }

    async function salvarAssento(
      ingresso: Ingresso,
      assento: Assento,
      status: 'VALIDO' | 'CANCELADO',
    ): Promise<void> {
      await dataSource.getRepository(IngressoAssento).save(
        dataSource.getRepository(IngressoAssento).create({
          ingressoId: ingresso.id,
          eventoId: ingresso.eventoId,
          assentoId: assento.id,
          assentoIdentificacao: `${assento.fila}${assento.numero}`,
          assentoTipo: assento.tipo,
          status,
        }),
      );
    }
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('lista os assentos com ingresso válido e ignora cancelados', async () => {
    const validos = await adapter.buscarAssentosComIngresso([
      assentoA1.id,
      assentoA2.id,
    ]);

    expect(validos).toEqual(new Set([assentoA1.id, assentoA2.id]));
  });

  it('filtra por evento no escopo operacional', async () => {
    await expect(
      adapter.buscarAssentosComIngressoValidoNoEscopo(
        [assentoA1.id, assentoA2.id],
        'evento-1',
      ),
    ).resolves.toEqual(new Set([assentoA1.id]));
    await expect(
      adapter.buscarAssentosComIngressoValidoNoEscopo(
        [assentoA1.id, assentoA2.id],
        'evento-2',
      ),
    ).resolves.toEqual(new Set([assentoA2.id]));
    await expect(
      adapter.buscarAssentosComIngressoValidoNoEscopo(
        [assentoA1.id, assentoA2.id],
        'evento-3',
      ),
    ).resolves.toEqual(new Set());
  });

  it('considera ingresso futuro pelo evento_fim do snapshot', async () => {
    const futuros = await adapter.buscarAssentosComIngressoFuturo([
      assentoA1.id,
      assentoA2.id,
    ]);

    expect(futuros).toEqual(new Set([assentoA1.id, assentoA2.id]));
  });
});

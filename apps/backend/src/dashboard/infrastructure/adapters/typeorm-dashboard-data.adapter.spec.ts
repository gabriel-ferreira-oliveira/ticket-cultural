import type { DataSource } from 'typeorm';
import { TypeOrmDashboardDataAdapter } from './typeorm-dashboard-data.adapter';
import { FALLBACK_CATEGORY_ID } from './dashboard-sql-mapper';

interface MockQueryRunner {
  connect: jest.Mock;
  startTransaction: jest.Mock;
  commitTransaction: jest.Mock;
  rollbackTransaction: jest.Mock;
  release: jest.Mock;
  query: jest.Mock;
  isTransactionActive: boolean;
}

function createMockQueryRunner(
  responder: (sql: string, params?: unknown[]) => unknown,
): { dataSource: DataSource; queryRunner: MockQueryRunner } {
  const queryRunner: MockQueryRunner = {
    isTransactionActive: false,
    connect: jest.fn().mockResolvedValue(undefined),
    startTransaction: jest.fn().mockImplementation(() => {
      queryRunner.isTransactionActive = true;
      return Promise.resolve();
    }),
    commitTransaction: jest.fn().mockImplementation(() => {
      queryRunner.isTransactionActive = false;
      return Promise.resolve();
    }),
    rollbackTransaction: jest.fn().mockImplementation(() => {
      queryRunner.isTransactionActive = false;
      return Promise.resolve();
    }),
    release: jest.fn().mockResolvedValue(undefined),
    query: jest.fn().mockImplementation((sql: string, params?: unknown[]) => {
      if (sql === 'SET TRANSACTION READ ONLY') {
        return Promise.resolve();
      }
      return Promise.resolve(responder(sql, params));
    }),
  };

  const dataSource = {
    createQueryRunner: jest.fn().mockReturnValue(queryRunner),
  } as unknown as DataSource;

  return { dataSource, queryRunner };
}

describe('TypeOrmDashboardDataAdapter', () => {
  it('executa em transação somente leitura REPEATABLE READ e encerra cedo sem eventos', async () => {
    const { dataSource, queryRunner } = createMockQueryRunner(() => []);
    const adapter = new TypeOrmDashboardDataAdapter(dataSource);

    const snapshot = await adapter.loadSnapshot({
      range: { start: '2026-06-01', end: '2026-11-30' },
    });

    expect(snapshot).toEqual({
      events: [],
      attendances: [],
      retentionHistory: [],
    });
    expect(queryRunner.connect).toHaveBeenCalledTimes(1);
    expect(queryRunner.startTransaction).toHaveBeenCalledWith(
      'REPEATABLE READ',
    );
    expect(queryRunner.query).toHaveBeenNthCalledWith(
      1,
      'SET TRANSACTION READ ONLY',
    );
    expect(queryRunner.query).toHaveBeenCalledTimes(2);
    expect(queryRunner.commitTransaction).toHaveBeenCalledTimes(1);
    expect(queryRunner.rollbackTransaction).not.toHaveBeenCalled();
    expect(queryRunner.release).toHaveBeenCalledTimes(1);
  });

  it('faz rollback e libera a conexão quando uma consulta falha', async () => {
    const { dataSource, queryRunner } = createMockQueryRunner(() => {
      throw new Error('falha de leitura no banco');
    });
    const adapter = new TypeOrmDashboardDataAdapter(dataSource);

    await expect(
      adapter.loadSnapshot({
        range: { start: '2026-06-01', end: '2026-11-30' },
      }),
    ).rejects.toThrow('falha de leitura no banco');

    expect(queryRunner.rollbackTransaction).toHaveBeenCalledTimes(1);
    expect(queryRunner.commitTransaction).not.toHaveBeenCalled();
    expect(queryRunner.release).toHaveBeenCalledTimes(1);
  });

  it('filtra eventos pela data local America/Sao_Paulo e parametriza categoryIds', async () => {
    const { dataSource, queryRunner } = createMockQueryRunner((sql) => {
      if (sql.includes('FROM eventos e')) {
        return [
          {
            // 2026-10-01 01:00 UTC = 2026-09-30 22:00 BRT -> fora de outubro
            id: 'evt-fora',
            titulo: 'Evento de Setembro',
            data_horario_inicio: new Date('2026-10-01T01:00:00Z'),
            organizador_id: 'org-1',
            organizador_nome: 'SECULT',
          },
          {
            // 2026-10-15 22:00 UTC = 2026-10-15 19:00 BRT -> dentro de outubro
            id: 'evt-dentro',
            titulo: 'Concerto de Outubro',
            data_horario_inicio: new Date('2026-10-15T22:00:00Z'),
            organizador_id: 'org-1',
            organizador_nome: 'SECULT',
          },
        ];
      }
      if (sql.includes('FROM assentos a')) {
        return [
          { tipo: 'SIMPLES', total: 372 },
          { tipo: 'DUPLO', total: 10 },
          { tipo: 'CADEIRANTE', total: 8 },
        ];
      }
      if (sql.includes('INNER JOIN bloqueios_assento')) {
        return [{ evento_id: 'evt-dentro', tipo: 'SIMPLES', total: 2 }];
      }
      if (sql.includes('COUNT(*) FILTER')) {
        return [
          {
            evento_id: 'evt-dentro',
            tipo: 'SIMPLES',
            issued_tickets: 3,
            valid_tickets: 2,
          },
        ];
      }
      if (sql.includes('titular_neighborhood')) {
        return [
          {
            evento_id: 'evt-dentro',
            espectador_id: 10,
            dependente_id: null,
            titular_deleted_at: null,
            titular_birth_date: '1992-03-10',
            titular_neighborhood: 'Centro',
            titular_postal_code: '74000000',
            titular_has_disability: false,
            titular_disability_description: null,
            dependente_deleted_at: null,
            dependente_birth_date: null,
            dependente_has_disability: null,
            dependente_disability_description: null,
          },
          {
            evento_id: 'evt-dentro',
            espectador_id: 10,
            dependente_id: 5,
            titular_deleted_at: null,
            titular_birth_date: '1992-03-10',
            titular_neighborhood: 'Centro',
            titular_postal_code: '74000000',
            titular_has_disability: false,
            titular_disability_description: null,
            dependente_deleted_at: null,
            dependente_birth_date: '2016-06-20',
            dependente_has_disability: true,
            dependente_disability_description: 'Visual',
          },
        ];
      }
      if (sql.includes("'ESPECTADOR' AS person_kind")) {
        return [
          {
            person_kind: 'ESPECTADOR',
            person_id: 10,
            evento_id: 'evt-dentro',
            data_horario_inicio: new Date('2026-10-15T22:00:00Z'),
          },
          {
            person_kind: 'ESPECTADOR',
            person_id: 10,
            evento_id: 'evt-posterior',
            data_horario_inicio: new Date('2026-11-20T22:00:00Z'),
          },
        ];
      }
      if (sql.includes("'DEPENDENTE' AS person_kind")) {
        return [
          {
            person_kind: 'DEPENDENTE',
            person_id: 5,
            evento_id: 'evt-dentro',
            data_horario_inicio: new Date('2026-10-15T22:00:00Z'),
          },
        ];
      }
      return [];
    });

    const adapter = new TypeOrmDashboardDataAdapter(dataSource);
    const snapshot = await adapter.loadSnapshot({
      range: { start: '2026-10-01', end: '2026-10-31' },
      categoryIds: ['org-1'],
    });

    const eventsQueryCall = queryRunner.query.mock.calls[1] as [
      string,
      unknown[],
    ];
    expect(eventsQueryCall[1]).toEqual([
      '2026-10-01',
      '2026-10-31',
      ['cancelado', 'desabilitado'],
      ['org-1'],
      FALLBACK_CATEGORY_ID,
    ]);

    const queryCalls = queryRunner.query.mock.calls as [string, unknown[]?][];
    const blockedSeatsQuery = queryCalls.find(([sql]) =>
      sql.includes('INNER JOIN bloqueios_assento'),
    );
    expect(blockedSeatsQuery?.[0]).toContain('WHERE NOT EXISTS');

    expect(snapshot.events).toHaveLength(1);
    expect(snapshot.events[0]).toMatchObject({
      id: 'evt-dentro',
      name: 'Concerto de Outubro',
      categoryId: 'org-1',
      categoryName: 'SECULT',
      totalSeats: 390,
      blockedSeats: 2,
      issuedTickets: 3,
      validTickets: 2,
      seatFacts: [
        { type: 'SIMPLES', registered: 372, occupied: 2, blocked: 2 },
        { type: 'DUPLO', registered: 10, occupied: 0, blocked: 0 },
        { type: 'CADEIRANTE', registered: 8, occupied: 0, blocked: 0 },
      ],
    });
    expect(snapshot.attendances).toHaveLength(2);
    expect(snapshot.attendances[0]).toMatchObject({
      attendeeId: 'espectador:10',
      ageAtEvent: 34,
      neighborhood: 'Centro',
      postalCode: '74000000',
      disabilityTypes: [],
    });
    expect(snapshot.attendances[1]).toMatchObject({
      attendeeId: 'dependente:5',
      ageAtEvent: 10,
      neighborhood: 'Centro',
      postalCode: '74000000',
      disabilityTypes: ['VISUAL'],
    });
    expect(snapshot.retentionHistory).toHaveLength(3);
    expect(
      snapshot.retentionHistory.some(
        (item) =>
          item.personId === 'espectador:10' && item.eventId === 'evt-posterior',
      ),
    ).toBe(true);
  });
});

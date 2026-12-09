import { Injectable } from '@nestjs/common';
import { DataSource, type QueryRunner } from 'typeorm';
import type {
  DashboardDataPort,
  SnapshotQuery,
} from '../../application/ports/dashboard-data.port';
import { localDateString } from '../../domain/date-range';
import type { DashboardSnapshot } from '../../domain/facts';
import {
  buildAttendanceFacts,
  buildEventFacts,
  buildRetentionFacts,
  FALLBACK_CATEGORY_ID,
  type RawAttendanceRow,
  type RawEventRow,
  type RawEventSeatCountRow,
  type RawEventTicketTotalsRow,
  type RawRetentionRow,
  type RawSeatCountRow,
} from './dashboard-sql-mapper';

interface RawEventSeatTicketRow {
  evento_id: string;
  tipo: RawSeatCountRow['tipo'];
  issued_tickets: number | string;
  valid_tickets: number | string;
}

const EXCLUDED_EVENT_STATUSES = ['cancelado', 'desabilitado'];

@Injectable()
export class TypeOrmDashboardDataAdapter implements DashboardDataPort {
  constructor(private readonly dataSource: DataSource) {}

  async loadSnapshot(query: SnapshotQuery): Promise<DashboardSnapshot> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction('REPEATABLE READ');

    try {
      await queryRunner.query('SET TRANSACTION READ ONLY');
      const snapshot = await this.buildSnapshot(queryRunner, query);
      await queryRunner.commitTransaction();
      return snapshot;
    } catch (error) {
      if (queryRunner.isTransactionActive) {
        await queryRunner.rollbackTransaction();
      }
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private async buildSnapshot(
    queryRunner: QueryRunner,
    query: SnapshotQuery,
  ): Promise<DashboardSnapshot> {
    const rawEvents = await this.loadEventsInRange(queryRunner, query);
    if (rawEvents.length === 0) {
      return { events: [], attendances: [], retentionHistory: [] };
    }

    const eventIds = rawEvents.map((event) => event.id);
    const registeredSeats = await this.loadRegisteredSeats(queryRunner);
    const blockedSeats = await this.loadBlockedSeats(queryRunner, eventIds);
    const seatTicketRows = await this.loadSeatTicketCounts(
      queryRunner,
      eventIds,
    );
    const { occupiedSeats, ticketTotals } =
      this.splitSeatTicketCounts(seatTicketRows);

    const events = buildEventFacts({
      events: rawEvents,
      registeredSeats,
      blockedSeats,
      occupiedSeats,
      ticketTotals,
    });
    const eventsById = new Map(events.map((event) => [event.id, event]));
    const rawAttendances = await this.loadAttendances(queryRunner, eventIds);
    const attendances = buildAttendanceFacts(rawAttendances, eventsById);
    const rawRetention = await this.loadRetentionHistory(
      queryRunner,
      rawAttendances,
    );

    return {
      events,
      attendances,
      retentionHistory: buildRetentionFacts(rawRetention),
    };
  }

  private async loadEventsInRange(
    queryRunner: QueryRunner,
    query: SnapshotQuery,
  ): Promise<RawEventRow[]> {
    const categoryIds = query.categoryIds?.filter((id) => id.length > 0) ?? [];
    const params: unknown[] = [
      query.range.start,
      query.range.end,
      EXCLUDED_EVENT_STATUSES,
    ];
    let categoryFilterSql = '';
    if (categoryIds.length > 0) {
      params.push(categoryIds, FALLBACK_CATEGORY_ID);
      categoryFilterSql =
        ' AND COALESCE(e.id_organizador::text, $5) = ANY($4::text[])';
    }

    const rows = (await queryRunner.query(
      `SELECT
        e.id::text AS id,
        e.titulo AS titulo,
        e.data_horario_inicio AS data_horario_inicio,
        o.id::text AS organizador_id,
        o.nome AS organizador_nome
      FROM eventos e
      LEFT JOIN organizadores o ON o.id = e.id_organizador
      WHERE e."deletedAt" IS NULL
        AND LOWER(e.status) <> ALL($3::text[])
        AND e.data_horario_inicio >= ($1::date - INTERVAL '1 day')
        AND e.data_horario_inicio < ($2::date + INTERVAL '2 days')${categoryFilterSql}
      ORDER BY e.data_horario_inicio ASC, e.id ASC`,
      params,
    )) as RawEventRow[];

    return rows.filter((row) => {
      const startsAt =
        row.data_horario_inicio instanceof Date
          ? row.data_horario_inicio
          : new Date(row.data_horario_inicio);
      const localDate = localDateString(startsAt);
      return localDate >= query.range.start && localDate <= query.range.end;
    });
  }

  private async loadRegisteredSeats(
    queryRunner: QueryRunner,
  ): Promise<RawSeatCountRow[]> {
    return (await queryRunner.query(
      `SELECT
        a.tipo AS tipo,
        COUNT(*)::int AS total
      FROM assentos a
      WHERE a."deletedAt" IS NULL
      GROUP BY a.tipo`,
    )) as RawSeatCountRow[];
  }

  private async loadBlockedSeats(
    queryRunner: QueryRunner,
    eventIds: string[],
  ): Promise<RawEventSeatCountRow[]> {
    return (await queryRunner.query(
      `SELECT
        evt.evento_id AS evento_id,
        a.tipo AS tipo,
        COUNT(DISTINCT a.id)::int AS total
      FROM unnest($1::text[]) AS evt(evento_id)
      INNER JOIN bloqueios_assento b
        ON b."deletedAt" IS NULL
        AND b."desbloqueadoEm" IS NULL
        AND (
          b.abrangencia = 'TODOS'
          OR (b.abrangencia = 'EVENTO' AND b."eventoId"::text = evt.evento_id)
        )
      INNER JOIN assentos a
        ON a.id = b."assentoId"
        AND a."deletedAt" IS NULL
      WHERE NOT EXISTS (
        SELECT 1
        FROM ingressos_assentos ia
        INNER JOIN ingressos i
          ON i.id = ia.ingresso_id
          AND i."deletedAt" IS NULL
        WHERE ia."deletedAt" IS NULL
          AND ia.evento_id = evt.evento_id
          AND ia.assento_id = a.id
          AND ia.status = 'VALIDO'
          AND i.status = 'VALIDO'
      )
      GROUP BY evt.evento_id, a.tipo`,
      [eventIds],
    )) as RawEventSeatCountRow[];
  }

  private async loadSeatTicketCounts(
    queryRunner: QueryRunner,
    eventIds: string[],
  ): Promise<RawEventSeatTicketRow[]> {
    return (await queryRunner.query(
      `SELECT
        ia.evento_id AS evento_id,
        ia.assento_tipo AS tipo,
        COUNT(*)::int AS issued_tickets,
        COUNT(*) FILTER (
          WHERE ia.status = 'VALIDO' AND i.status = 'VALIDO'
        )::int AS valid_tickets
      FROM ingressos_assentos ia
      INNER JOIN ingressos i
        ON i.id = ia.ingresso_id
        AND i."deletedAt" IS NULL
      WHERE ia."deletedAt" IS NULL
        AND ia.evento_id = ANY($1::text[])
      GROUP BY ia.evento_id, ia.assento_tipo`,
      [eventIds],
    )) as RawEventSeatTicketRow[];
  }

  private splitSeatTicketCounts(rows: RawEventSeatTicketRow[]): {
    occupiedSeats: RawEventSeatCountRow[];
    ticketTotals: RawEventTicketTotalsRow[];
  } {
    const occupiedSeats: RawEventSeatCountRow[] = [];
    const totalsByEvent = new Map<string, { issued: number; valid: number }>();

    for (const row of rows) {
      const issued = Number(row.issued_tickets);
      const valid = Number(row.valid_tickets);
      occupiedSeats.push({
        evento_id: row.evento_id,
        tipo: row.tipo,
        total: valid,
      });
      const current = totalsByEvent.get(row.evento_id) ?? {
        issued: 0,
        valid: 0,
      };
      current.issued += issued;
      current.valid += valid;
      totalsByEvent.set(row.evento_id, current);
    }

    const ticketTotals: RawEventTicketTotalsRow[] = [
      ...totalsByEvent.entries(),
    ].map(([evento_id, totals]) => ({
      evento_id,
      issued_tickets: totals.issued,
      valid_tickets: totals.valid,
    }));

    return { occupiedSeats, ticketTotals };
  }

  private async loadAttendances(
    queryRunner: QueryRunner,
    eventIds: string[],
  ): Promise<RawAttendanceRow[]> {
    return (await queryRunner.query(
      `SELECT
        ia.evento_id AS evento_id,
        i.espectador_id AS espectador_id,
        idp.dependente_id AS dependente_id,
        esp."deletedAt" AS titular_deleted_at,
        p.data_nascimento AS titular_birth_date,
        p.bairro AS titular_neighborhood,
        p.cep AS titular_postal_code,
        esp.possui_deficiencia AS titular_has_disability,
        td_esp.tipo_deficiencia AS titular_disability_description,
        dep."deletedAt" AS dependente_deleted_at,
        dep.data_nascimento AS dependente_birth_date,
        dep.possui_deficiencia AS dependente_has_disability,
        td_dep.tipo_deficiencia AS dependente_disability_description
      FROM ingressos_assentos ia
      INNER JOIN ingressos i
        ON i.id = ia.ingresso_id
        AND i."deletedAt" IS NULL
      LEFT JOIN espectador esp
        ON esp.id_espectador = i.espectador_id
      LEFT JOIN "Pessoa" p
        ON p.id_pessoa = esp.id_pessoa
      LEFT JOIN tipo_deficiencia td_esp
        ON td_esp.id_deficiencia = esp.id_tipo_deficiencia
      LEFT JOIN ingressos_dependentes idp
        ON idp.id = ia.ingresso_dependente_id
        AND idp."deletedAt" IS NULL
      LEFT JOIN dependente dep
        ON dep.id_dependente = idp.dependente_id
      LEFT JOIN tipo_deficiencia td_dep
        ON td_dep.id_deficiencia = dep.id_tipo_deficiencia
      WHERE ia."deletedAt" IS NULL
        AND ia.status = 'VALIDO'
        AND i.status = 'VALIDO'
        AND ia.evento_id = ANY($1::text[])`,
      [eventIds],
    )) as RawAttendanceRow[];
  }

  private async loadRetentionHistory(
    queryRunner: QueryRunner,
    rawAttendances: RawAttendanceRow[],
  ): Promise<RawRetentionRow[]> {
    const espectadorIds = [
      ...new Set(
        rawAttendances
          .filter((row) => row.dependente_id === null)
          .map((row) => row.espectador_id),
      ),
    ];
    const dependenteIds = [
      ...new Set(
        rawAttendances
          .map((row) => row.dependente_id)
          .filter((id): id is number => id !== null),
      ),
    ];

    const history: RawRetentionRow[] = [];
    if (espectadorIds.length > 0) {
      const titularRows = (await queryRunner.query(
        `SELECT DISTINCT
          'ESPECTADOR' AS person_kind,
          i.espectador_id AS person_id,
          e.id::text AS evento_id,
          e.data_horario_inicio AS data_horario_inicio
        FROM ingressos_assentos ia
        INNER JOIN ingressos i
          ON i.id = ia.ingresso_id
          AND i."deletedAt" IS NULL
        INNER JOIN eventos e
          ON e.id::text = ia.evento_id
          AND e."deletedAt" IS NULL
          AND LOWER(e.status) <> ALL($2::text[])
        WHERE ia."deletedAt" IS NULL
          AND ia.status = 'VALIDO'
          AND i.status = 'VALIDO'
          AND ia.ingresso_dependente_id IS NULL
          AND i.espectador_id = ANY($1::int[])`,
        [espectadorIds, EXCLUDED_EVENT_STATUSES],
      )) as RawRetentionRow[];
      history.push(...titularRows);
    }

    if (dependenteIds.length > 0) {
      const dependenteRows = (await queryRunner.query(
        `SELECT DISTINCT
          'DEPENDENTE' AS person_kind,
          idp.dependente_id AS person_id,
          e.id::text AS evento_id,
          e.data_horario_inicio AS data_horario_inicio
        FROM ingressos_assentos ia
        INNER JOIN ingressos i
          ON i.id = ia.ingresso_id
          AND i."deletedAt" IS NULL
        INNER JOIN ingressos_dependentes idp
          ON idp.id = ia.ingresso_dependente_id
          AND idp."deletedAt" IS NULL
        INNER JOIN eventos e
          ON e.id::text = ia.evento_id
          AND e."deletedAt" IS NULL
          AND LOWER(e.status) <> ALL($2::text[])
        WHERE ia."deletedAt" IS NULL
          AND ia.status = 'VALIDO'
          AND i.status = 'VALIDO'
          AND idp.dependente_id = ANY($1::int[])`,
        [dependenteIds, EXCLUDED_EVENT_STATUSES],
      )) as RawRetentionRow[];
      history.push(...dependenteRows);
    }

    return history;
  }
}

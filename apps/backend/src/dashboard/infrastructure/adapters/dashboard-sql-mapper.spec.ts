import {
  buildAttendanceFacts,
  buildEventFacts,
  buildRetentionFacts,
  computeAgeAtEvent,
  dependenteAttendeeId,
  FALLBACK_CATEGORY_ID,
  FALLBACK_CATEGORY_NAME,
  mapDisabilityTypes,
  titularAttendeeId,
} from './dashboard-sql-mapper';

describe('dashboard-sql-mapper', () => {
  describe('mapDisabilityTypes', () => {
    it('mapeia catálogo tipo_deficiencia para DisabilityType', () => {
      expect(mapDisabilityTypes(true, 'Visual')).toEqual(['VISUAL']);
      expect(mapDisabilityTypes(true, 'Auditiva')).toEqual(['AUDITIVA']);
      expect(mapDisabilityTypes(true, 'Física')).toEqual([
        'MOBILIDADE_REDUZIDA',
      ]);
      expect(mapDisabilityTypes(true, 'Cadeirante')).toEqual([
        'MOBILIDADE_REDUZIDA',
      ]);
      expect(mapDisabilityTypes(true, 'Mobilidade reduzida')).toEqual([
        'MOBILIDADE_REDUZIDA',
      ]);
      expect(mapDisabilityTypes(true, 'Intelectual')).toEqual(['OUTRA']);
      expect(mapDisabilityTypes(true, 'Múltipla')).toEqual(['OUTRA']);
      expect(mapDisabilityTypes(true, 'Outra')).toEqual(['OUTRA']);
    });

    it('trata possui_deficiencia true sem tipo como OUTRA e false/null como vazio', () => {
      expect(mapDisabilityTypes(true, null)).toEqual(['OUTRA']);
      expect(mapDisabilityTypes(false, 'Visual')).toEqual([]);
      expect(mapDisabilityTypes(null, null)).toEqual([]);
      expect(mapDisabilityTypes(null, 'Auditiva')).toEqual(['AUDITIVA']);
    });
  });

  describe('computeAgeAtEvent', () => {
    it('calcula idade exata na data local do evento', () => {
      expect(computeAgeAtEvent('2026-10-15', '2000-10-15')).toBe(26);
      expect(computeAgeAtEvent('2026-10-14', '2000-10-15')).toBe(25);
      expect(
        computeAgeAtEvent('2026-10-15', new Date('1995-05-12T00:00:00Z')),
      ).toBe(31);
    });

    it('devolve null quando nascimento é ausente, inválido ou posterior ao evento', () => {
      expect(computeAgeAtEvent('2026-10-15', null)).toBeNull();
      expect(computeAgeAtEvent('2026-10-15', 'invalido')).toBeNull();
      expect(computeAgeAtEvent('2026-10-15', '2027-01-01')).toBeNull();
    });
  });

  describe('buildEventFacts', () => {
    it('monta EventFact com organizador como categoria e contagens por tipo de assento', () => {
      const events = buildEventFacts({
        events: [
          {
            id: 'evt-1',
            titulo: 'Concerto de Cordas',
            data_horario_inicio: new Date('2026-10-20T22:00:00Z'),
            organizador_id: 'org-1',
            organizador_nome: 'SECULT',
          },
          {
            id: 'evt-2',
            titulo: 'Evento Sem Organizador',
            data_horario_inicio: new Date('2026-10-21T01:00:00Z'),
            organizador_id: null,
            organizador_nome: null,
          },
        ],
        registeredSeats: [
          { tipo: 'SIMPLES', total: 372 },
          { tipo: 'DUPLO', total: 10 },
          { tipo: 'CADEIRANTE', total: 8 },
        ],
        blockedSeats: [{ evento_id: 'evt-1', tipo: 'SIMPLES', total: 2 }],
        occupiedSeats: [
          { evento_id: 'evt-1', tipo: 'SIMPLES', total: 120 },
          { evento_id: 'evt-1', tipo: 'CADEIRANTE', total: 6 },
        ],
        ticketTotals: [
          { evento_id: 'evt-1', issued_tickets: 131, valid_tickets: 126 },
        ],
      });

      expect(events).toHaveLength(2);
      expect(events[0]).toMatchObject({
        id: 'evt-1',
        name: 'Concerto de Cordas',
        categoryId: 'org-1',
        categoryName: 'SECULT',
        startsAtLocalDate: '2026-10-20',
        totalSeats: 390,
        blockedSeats: 2,
        issuedTickets: 131,
        validTickets: 126,
        seatFacts: [
          { type: 'SIMPLES', registered: 372, occupied: 120, blocked: 2 },
          { type: 'DUPLO', registered: 10, occupied: 0, blocked: 0 },
          { type: 'CADEIRANTE', registered: 8, occupied: 6, blocked: 0 },
        ],
      });
      // 01:00 UTC equivale a 22:00 do dia anterior em America/Sao_Paulo
      expect(events[1]).toMatchObject({
        id: 'evt-2',
        categoryId: FALLBACK_CATEGORY_ID,
        categoryName: FALLBACK_CATEGORY_NAME,
        startsAtLocalDate: '2026-10-20',
        totalSeats: 390,
        blockedSeats: 0,
        issuedTickets: 0,
        validTickets: 0,
      });
    });
  });

  describe('buildAttendanceFacts', () => {
    const [event] = buildEventFacts({
      events: [
        {
          id: 'evt-1',
          titulo: 'Concerto',
          data_horario_inicio: new Date('2026-10-20T22:00:00Z'),
          organizador_id: 'org-1',
          organizador_nome: 'SECULT',
        },
      ],
      registeredSeats: [{ tipo: 'SIMPLES', total: 10 }],
      blockedSeats: [],
      occupiedSeats: [],
      ticketTotals: [],
    });
    const eventsById = new Map([[event.id, event]]);

    it('separa IDs de titular e dependente e herda localização do titular (RN-11/RN-12)', () => {
      const attendances = buildAttendanceFacts(
        [
          {
            evento_id: 'evt-1',
            espectador_id: 1,
            dependente_id: null,
            titular_deleted_at: null,
            titular_birth_date: '1990-05-10',
            titular_neighborhood: ' Centro ',
            titular_postal_code: '74000000',
            titular_has_disability: true,
            titular_disability_description: 'Visual',
            dependente_deleted_at: null,
            dependente_birth_date: null,
            dependente_has_disability: null,
            dependente_disability_description: null,
          },
          {
            evento_id: 'evt-1',
            espectador_id: 1,
            dependente_id: 1,
            titular_deleted_at: null,
            titular_birth_date: '1990-05-10',
            titular_neighborhood: ' Centro ',
            titular_postal_code: '74000000',
            titular_has_disability: true,
            titular_disability_description: 'Visual',
            dependente_deleted_at: null,
            dependente_birth_date: '2018-01-10',
            dependente_has_disability: true,
            dependente_disability_description: 'Física',
          },
        ],
        eventsById,
      );

      expect(attendances).toEqual([
        {
          attendeeId: titularAttendeeId(1),
          eventId: 'evt-1',
          eventStartsAt: event.startsAt,
          ageAtEvent: 36,
          neighborhood: 'Centro',
          postalCode: '74000000',
          disabilityTypes: ['VISUAL'],
        },
        {
          attendeeId: dependenteAttendeeId(1),
          eventId: 'evt-1',
          eventStartsAt: event.startsAt,
          ageAtEvent: 8,
          neighborhood: 'Centro',
          postalCode: '74000000',
          disabilityTypes: ['MOBILIDADE_REDUZIDA'],
        },
      ]);
    });

    it('trata cadastro excluído logicamente como não informado mantendo a presença (RN-29)', () => {
      const attendances = buildAttendanceFacts(
        [
          {
            evento_id: 'evt-1',
            espectador_id: 7,
            dependente_id: null,
            titular_deleted_at: new Date('2026-11-01T10:00:00Z'),
            titular_birth_date: '1980-01-01',
            titular_neighborhood: 'Setor Bueno',
            titular_postal_code: '74210000',
            titular_has_disability: true,
            titular_disability_description: 'Auditiva',
            dependente_deleted_at: null,
            dependente_birth_date: null,
            dependente_has_disability: null,
            dependente_disability_description: null,
          },
        ],
        eventsById,
      );

      expect(attendances).toEqual([
        {
          attendeeId: 'espectador:7',
          eventId: 'evt-1',
          eventStartsAt: event.startsAt,
          ageAtEvent: null,
          neighborhood: null,
          postalCode: null,
          disabilityTypes: [],
        },
      ]);
    });
  });

  describe('buildRetentionFacts', () => {
    it('aplica namespace correto para titular e dependente', () => {
      const facts = buildRetentionFacts([
        {
          person_kind: 'ESPECTADOR',
          person_id: 4,
          evento_id: 'evt-1',
          data_horario_inicio: '2026-08-01T20:00:00Z',
        },
        {
          person_kind: 'DEPENDENTE',
          person_id: 4,
          evento_id: 'evt-2',
          data_horario_inicio: new Date('2026-09-01T20:00:00Z'),
        },
      ]);

      expect(facts).toEqual([
        {
          personId: 'espectador:4',
          eventId: 'evt-1',
          eventStartsAt: new Date('2026-08-01T20:00:00Z'),
        },
        {
          personId: 'dependente:4',
          eventId: 'evt-2',
          eventStartsAt: new Date('2026-09-01T20:00:00Z'),
        },
      ]);
    });
  });
});

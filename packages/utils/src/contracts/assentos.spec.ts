import {
  ABRANGENCIAS_BLOQUEIO,
  ASSENTO_ROLES,
  ERROR_CODES,
  MOTIVOS_BLOQUEIO,
  SETORES_ASSENTO,
  SITUACOES_NO_EVENTO,
  TIPOS_ASSENTO,
} from "../index";

describe("Assentos contracts", () => {
  it("exports the seat type enum", () => {
    expect(TIPOS_ASSENTO).toEqual(["SIMPLES", "DUPLO", "CADEIRANTE"]);
  });

  it("exports the block reason and scope enums", () => {
    expect(MOTIVOS_BLOQUEIO).toEqual(["MANUTENCAO", "RESERVA"]);
    expect(ABRANGENCIAS_BLOQUEIO).toEqual(["TODOS", "EVENTO"]);
  });

  it("exports the event situation and layout sector enums", () => {
    expect(SITUACOES_NO_EVENTO).toEqual([
      "DISPONIVEL",
      "OCUPADO",
      "BLOQUEADO_MANUTENCAO",
      "BLOQUEADO_RESERVA",
    ]);
    expect(SETORES_ASSENTO).toEqual([
      "ESQUERDO",
      "CENTRAL",
      "DIREITO",
      "IMPRENSA",
    ]);
  });

  it("exports the English seat roles", () => {
    expect(ASSENTO_ROLES).toEqual({
      create: "assentos:create",
      read: "assentos:read",
      mapRead: "assentos:consultar-mapa",
      update: "assentos:update",
      blockCreate: "bloqueios:create",
      blockRead: "bloqueios:read",
      blockUpdate: "bloqueios:update",
      blockUnlock: "bloqueios:unlock",
    });
  });

  it("adds the seat error codes", () => {
    const expected = [
      "SEAT_INVALID_IDENTIFICATION",
      "SEAT_IDENTIFICATION_EXISTS",
      "SEAT_NOT_FOUND",
      "SEAT_HAS_TICKET",
      "SEQUENCE_INVALID_RANGE",
      "EVENT_NOT_FOUND",
      "BLOCK_NOT_FOUND",
      "BLOCK_TICKET_IN_SCOPE",
      "BLOCK_ALREADY_EXISTS",
      "BLOCK_STALE_VERSION",
      "BLOCK_OUTSIDE_WINDOW",
      "BLOCK_INVALID_SCOPE",
      "SEAT_BLOCKED",
      "SEAT_OCCUPIED",
    ];

    for (const code of expected) {
      expect(ERROR_CODES).toHaveProperty(code, code);
    }
  });
});

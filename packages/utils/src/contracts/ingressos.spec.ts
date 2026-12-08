import {
  ERROR_CODES,
  INGRESSO_LIMITE_ASSENTOS,
  INGRESSO_MAX_DEPENDENTES,
  INGRESSO_ROLES,
  MOTIVOS_REIMPRESSAO,
  NECESSIDADES_OPERACIONAIS,
  STATUS_INGRESSO,
  mascararCpfUltimos3,
} from "../index";

describe("Ingressos contracts", () => {
  it("exports the ingress status", () => {
    expect(STATUS_INGRESSO).toEqual(["VALIDO", "CANCELADO"]);
  });

  it("exports the reprint reasons", () => {
    expect(MOTIVOS_REIMPRESSAO).toEqual([
      "PERDA_DANO",
      "FALHA_IMPRESSAO",
      "VIA_ERRADA",
    ]);
  });

  it("exports the operational needs", () => {
    expect(NECESSIDADES_OPERACIONAIS).toEqual([
      "CADEIRANTE",
      "OBESIDADE",
      "FISICA",
    ]);
  });

  it("limits one ticket to five seats and four dependents", () => {
    expect(INGRESSO_LIMITE_ASSENTOS).toBe(5);
    expect(INGRESSO_MAX_DEPENDENTES).toBe(4);
  });

  it("exports the ingress roles", () => {
    expect(INGRESSO_ROLES).toEqual({
      read: "ingressos:read",
      emit: "ingressos:emitir",
      reprint: "ingressos:reimprimir",
      cancel: "ingressos:cancelar",
      exchange: "ingressos:trocar-assento",
    });
  });

  it("masks the CPF keeping only the last three digits", () => {
    expect(mascararCpfUltimos3("52998224725")).toBe("********725");
    expect(mascararCpfUltimos3("529.982.247-25")).toBe("********725");
    expect(mascararCpfUltimos3("********725")).toBe("********725");
  });

  it("handles empty and short CPFs without exposing digits", () => {
    expect(mascararCpfUltimos3("")).toBe("********");
    expect(mascararCpfUltimos3(null)).toBe("********");
    expect(mascararCpfUltimos3(undefined)).toBe("********");
    expect(mascararCpfUltimos3("12")).toBe("********12");
  });

  it("adds the ingress error codes", () => {
    const expected = [
      "TICKET_NOT_FOUND",
      "TICKET_EVENT_UNAVAILABLE",
      "TICKET_OUTSIDE_EMISSION_WINDOW",
      "TICKET_SPECTATOR_INVALID",
      "TICKET_DEPENDENT_INVALID",
      "TICKET_SEAT_LIMIT",
      "TICKET_SEAT_UNAVAILABLE",
      "TICKET_SEAT_BLOCKED",
      "TICKET_SEAT_TYPE_INCOMPATIBLE",
      "TICKET_TITULAR_ALREADY_HAS_TICKET",
      "TICKET_DEPENDENT_ALREADY_HAS_TICKET",
      "TICKET_ALREADY_CANCELLED",
      "TICKET_OUTSIDE_REPRINT_WINDOW",
      "TICKET_REPRINT_REASON_REQUIRED",
      "TICKET_OUTSIDE_CANCEL_WINDOW",
      "TICKET_CANCEL_REASON_REQUIRED",
      "TICKET_OUTSIDE_EXCHANGE_WINDOW",
      "TICKET_EXCHANGE_SEAT_UNAVAILABLE",
      "TICKET_WRITE_NOT_ALLOWED",
      "TICKET_NUMBER_NOT_GENERATED",
    ];

    for (const code of expected) {
      expect(ERROR_CODES).toHaveProperty(code, code);
    }
  });
});

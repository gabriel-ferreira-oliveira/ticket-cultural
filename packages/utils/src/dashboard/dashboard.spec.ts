import {
  AGE_BANDS,
  COMPARISON_KINDS,
  COMPARISON_MAX_ITEMS,
  COMPARISON_MIN_ITEMS,
  DASHBOARD_PERMISSIONS,
  DEFAULT_PERIOD_PRESET,
  DISABILITY_TYPES,
  MAX_RETENTION_DAYS,
  MIN_GROUP_SIZE,
  PERIOD_PRESETS,
  RETENTION_UNITS,
} from "./index";

describe("Contratos do painel", () => {
  it("define os períodos aceitos e o padrão inicial", () => {
    expect(PERIOD_PRESETS).toEqual([
      "ONE_MONTH",
      "TWO_MONTHS",
      "SIX_MONTHS",
      "ONE_YEAR",
      "CUSTOM",
    ]);
    expect(DEFAULT_PERIOD_PRESET).toBe("SIX_MONTHS");
  });

  it("define as faixas etárias na ordem do mais jovem ao mais velho", () => {
    expect(AGE_BANDS).toEqual([
      "AGE_0_12",
      "AGE_13_17",
      "AGE_18_29",
      "AGE_30_44",
      "AGE_45_59",
      "AGE_60_PLUS",
    ]);
  });

  it("define os tipos de deficiência, unidades de retenção e tipos de comparação", () => {
    expect(DISABILITY_TYPES).toEqual([
      "VISUAL",
      "AUDITIVA",
      "MOBILIDADE_REDUZIDA",
      "OUTRA",
    ]);
    expect(RETENTION_UNITS).toEqual(["DAY", "MONTH", "YEAR"]);
    expect(COMPARISON_KINDS).toEqual(["EVENTS", "CATEGORIES", "PERIODS"]);
  });

  it("define as permissões e os limites do painel", () => {
    expect(DASHBOARD_PERMISSIONS).toEqual({
      READ: "dashboard:read",
      REPORT: "dashboard:report",
      SETTINGS: "dashboard:settings",
    });
    expect(MIN_GROUP_SIZE).toBe(5);
    expect(COMPARISON_MIN_ITEMS).toBe(2);
    expect(COMPARISON_MAX_ITEMS).toBe(5);
    expect(MAX_RETENTION_DAYS).toBe(3650);
  });
});

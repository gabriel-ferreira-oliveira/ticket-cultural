import { FormControl } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import {
  aplicarMascaraDataBr,
  aplicarMascaraDataHoraBr,
  aplicarMascaraHora24,
  dataBrParaIso,
  dataHoraBrParaIsoLocal,
  dataIsoValidaValidator,
  hora24hValidaValidator,
  isoDateTimeParaBr,
  isoParaDataBr,
  isValidIsoDate,
} from './date-br.util';

describe('date-br.util', () => {
  it('valida datas ISO considerando anos bissextos e dias inexistentes', () => {
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-02-31')).toBe(false);
    expect(isValidIsoDate('2026-12-20')).toBe(true);
  });

  it('converte entre ISO e dd/mm/aaaa e aplica máscara progressiva', () => {
    expect(aplicarMascaraDataBr('20122026')).toBe('20/12/2026');
    expect(aplicarMascaraDataBr('2012')).toBe('20/12');
    expect(isoParaDataBr('2026-12-20')).toBe('20/12/2026');
    expect(isoParaDataBr('')).toBe('');
    expect(dataBrParaIso('20/12/2026')).toBe('2026-12-20');
    expect(dataBrParaIso('31/02/2026')).toBeNull();
  });

  it('aplica máscara 24h e valida horários entre 00:00 e 23:59', () => {
    expect(aplicarMascaraHora24('2230')).toBe('22:30');
    expect(hora24hValidaValidator(new FormControl('22:00'))).toBeNull();
    expect(hora24hValidaValidator(new FormControl('24:00'))).toEqual({
      horaInvalida: true,
    });
    expect(hora24hValidaValidator(new FormControl('25:10'))).toEqual({
      horaInvalida: true,
    });
  });

  it('suporta data e hora combinadas em dd/mm/aaaa HH:mm', () => {
    expect(aplicarMascaraDataHoraBr('151220262230')).toBe('15/12/2026 22:30');
    expect(isoDateTimeParaBr('2026-12-15T22:30')).toBe('15/12/2026 22:30');
    expect(dataHoraBrParaIsoLocal('15/12/2026 22:30')).toBe('2026-12-15T22:30');
    expect(dataHoraBrParaIsoLocal('31/02/2026 22:30')).toBeNull();
    expect(dataHoraBrParaIsoLocal('15/12/2026 25:00')).toBeNull();
    expect(dataIsoValidaValidator(new FormControl('31/02/2026'))).toEqual({
      dataInvalida: true,
    });
  });
});

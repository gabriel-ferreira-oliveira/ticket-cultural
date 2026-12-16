import type { AbstractControl, ValidationErrors } from '@angular/forms';

export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_24H_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const ISO_DATETIME_LOCAL_RE =
  /^(\d{4}-\d{2}-\d{2})T((?:[01]\d|2[0-3]):[0-5]\d)(?::[0-5]\d(?:\.\d+)?)?/;

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() + 1 === month &&
    parsed.getDate() === day
  );
}

export function isoParaDataBr(iso: string): string {
  if (!iso) {
    return '';
  }
  if (!isValidIsoDate(iso)) {
    return iso;
  }
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

export function dataBrParaIso(br: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br);
  if (!match) {
    return null;
  }
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  return isValidIsoDate(iso) ? iso : null;
}

export function aplicarMascaraDataBr(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function aplicarMascaraHora24(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

export function isoDateTimeParaBr(isoLocal: string): string {
  if (!isoLocal) {
    return '';
  }
  const match = ISO_DATETIME_LOCAL_RE.exec(isoLocal);
  if (!match || !isValidIsoDate(match[1])) {
    return isoLocal;
  }
  return `${isoParaDataBr(match[1])} ${match[2]}`;
}

export function dataHoraBrParaIsoLocal(br: string): string | null {
  const match = /^(\d{2}\/\d{2}\/\d{4})\s+(\d{2}:\d{2})$/.exec(br.trim());
  if (!match) {
    return null;
  }
  const isoDate = dataBrParaIso(match[1]);
  if (!isoDate || !TIME_24H_RE.test(match[2])) {
    return null;
  }
  return `${isoDate}T${match[2]}`;
}

export function aplicarMascaraDataHoraBr(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 12);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  if (digits.length <= 8) {
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  }
  if (digits.length <= 10) {
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)} ${digits.slice(8)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)} ${digits.slice(8, 10)}:${digits.slice(10)}`;
}

export function dataIsoValidaValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const val = String(control.value ?? '').trim();
  if (!val) {
    return null;
  }
  return isValidIsoDate(val) ? null : { dataInvalida: true };
}

export function hora24hValidaValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const val = String(control.value ?? '').trim();
  if (!val) {
    return null;
  }
  return TIME_24H_RE.test(val) ? null : { horaInvalida: true };
}

export function abrirCalendarioNativo(picker: HTMLInputElement): void {
  try {
    const pickerConShow = picker as HTMLInputElement & {
      showPicker?: () => void;
    };
    if (typeof pickerConShow.showPicker === 'function') {
      pickerConShow.showPicker();
      return;
    }
  } catch {
    // Fallback para navegadores ou ambientes sem suporte a showPicker()
  }
  picker.focus();
  picker.click();
}

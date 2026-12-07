import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const textoObrigatorio: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  typeof c.value === 'string' && c.value.trim().length > 0 ? null : { espacos: true };

export const cpfValido: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const cpf = String(c.value ?? '').replace(/[.\-]/g, '');
  if (!cpf) return null;
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return { cpfInvalido: true };
  for (let pos = 9; pos <= 10; pos++) {
    let soma = 0;
    for (let i = 0; i < pos; i++) soma += Number(cpf[i]) * (pos + 1 - i);
    const resto = (soma * 10) % 11;
    if ((resto === 10 ? 0 : resto) !== Number(cpf[pos])) return { cpfInvalido: true };
  }
  return null;
};

export const telefoneValido: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const texto = String(c.value ?? '');
  return !texto || /^\d{10,11}$/.test(texto.replace(/[\s()-]/g, ''))
    ? null
    : { telefoneInvalido: true };
};
export const cepValido: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const texto = String(c.value ?? '');
  return !texto || /^\d{8}$/.test(texto.replace('-', '')) ? null : { cepInvalido: true };
};
export const nascimentoValido: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const texto = String(c.value ?? '');
  if (!texto) return null;
  const data = new Date(`${texto}T00:00:00`);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return !Number.isNaN(data.getTime()) && data < hoje ? null : { dataInvalida: true };
};

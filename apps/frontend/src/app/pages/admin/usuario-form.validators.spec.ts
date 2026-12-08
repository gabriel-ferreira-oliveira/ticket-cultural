import { FormControl } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { cpfValido } from './usuario-form.validators';

describe('validação de CPF', () => {
  it('aceita dígitos verificadores corretos e rejeita os incorretos', () => {
    expect(cpfValido(new FormControl('123.564.856-78'))).toBeNull();
    expect(cpfValido(new FormControl('123.564.856-45'))).toEqual({ cpfInvalido: true });
    expect(cpfValido(new FormControl('529.982.247-25'))).toBeNull();
    expect(cpfValido(new FormControl('101.234.567-01'))).toEqual({ cpfInvalido: true });
    expect(cpfValido(new FormControl('101.234.567-03'))).toBeNull();
  });
});

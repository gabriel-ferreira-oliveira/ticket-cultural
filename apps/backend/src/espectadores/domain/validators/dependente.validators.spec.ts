import {
  dataAtualSaoPaulo,
  validarDataNascimentoDependente,
  validarQuantidadeDependentes,
} from './dependente.validators';

describe('regras de dependentes', () => {
  it('aceita até quatro e rejeita quantidade acima do limite', () => {
    expect(() => validarQuantidadeDependentes(0)).not.toThrow();
    expect(() => validarQuantidadeDependentes(4)).not.toThrow();
    expect(() => validarQuantidadeDependentes(5)).toThrow();
  });

  it('aceita quem ainda não completou 18 anos', () => {
    expect(() =>
      validarDataNascimentoDependente('2008-12-09', '2026-12-08'),
    ).not.toThrow();
    expect(() =>
      validarDataNascimentoDependente('2008-12-08', '2026-12-08'),
    ).toThrow();
    expect(() =>
      validarDataNascimentoDependente('2008-12-07', '2026-12-08'),
    ).toThrow();
  });

  it('rejeita datas futuras e datas inexistentes', () => {
    expect(() =>
      validarDataNascimentoDependente('2026-12-09', '2026-12-08'),
    ).toThrow();
    expect(() =>
      validarDataNascimentoDependente('2025-02-29', '2026-12-08'),
    ).toThrow();
  });

  it('usa o dia civil de São Paulo para verificar a idade', () => {
    expect(dataAtualSaoPaulo(new Date('2026-12-08T01:00:00.000Z'))).toBe(
      '2026-12-07',
    );
  });
});

import { normalizarCep, normalizarCpf, normalizarEmail, normalizarTelefone } from './espectador.validators';

describe('validadores de espectador', () => {
  it('normaliza CPF válido e rejeita dígitos incorretos e sequências repetidas', () => {
    expect(normalizarCpf('529.982.247-25')).toBe('52998224725');
    expect(() => normalizarCpf('529.982.247-26')).toThrow();
    expect(() => normalizarCpf('111.111.111-11')).toThrow();
  });

  it('normaliza e valida e-mail', () => {
    expect(normalizarEmail(' Pessoa@EXEMPLO.COM ')).toBe('pessoa@exemplo.com');
    expect(() => normalizarEmail('pessoa@')).toThrow();
  });

  it('evidencia as limitações atuais frente à gramática RFC 5322', () => {
    expect(() => normalizarEmail('"nome com espaço"@example.com')).toThrow();
    expect(normalizarEmail('nome..sobrenome@example.com')).toBe('nome..sobrenome@example.com');
  });

  it('normaliza e valida CEP e telefone', () => {
    expect(normalizarCep('74000-000')).toBe('74000000');
    expect(() => normalizarCep('74000-00')).toThrow();
    expect(normalizarTelefone('(62) 99999-9999')).toBe('62999999999');
    expect(() => normalizarTelefone('62')).toThrow();
  });
});

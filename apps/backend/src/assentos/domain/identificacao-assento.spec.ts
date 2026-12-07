import { IdentificacaoAssento } from './identificacao-assento';
import { IdentificacaoAssentoInvalidaError } from './errors/identificacao-assento-invalida.error';
import { gerarSequencia } from './gerador-sequencia';
import { SequenciaInvalidaError } from './errors/sequencia-invalida.error';

describe('IdentificacaoAssento', () => {
  it('monta fila e número a partir de C14', () => {
    const identificacao = IdentificacaoAssento.criar('C14');

    expect(identificacao.fila).toBe('C');
    expect(identificacao.numero).toBe(14);
    expect(identificacao.valor).toBe('C14');
  });

  it('normaliza A05 para A5 e aceita minúsculas', () => {
    expect(IdentificacaoAssento.criar('A05').valor).toBe('A5');
    expect(IdentificacaoAssento.criar('c14').valor).toBe('C14');
  });

  it('aceita as poltronas de imprensa IMP1 e IMP2', () => {
    expect(IdentificacaoAssento.criar('IMP1').valor).toBe('IMP1');
    expect(IdentificacaoAssento.criar('imp2').valor).toBe('IMP2');
  });

  it.each(['', 'A', '14', 'A0', 'A40', 'IMP0', 'IMP3', 'Z10'])(
    'rejeita identificação inválida: %s',
    (valor) => {
      expect(() => IdentificacaoAssento.criar(valor)).toThrow(
        IdentificacaoAssentoInvalidaError,
      );
    },
  );
});

describe('gerarSequencia', () => {
  it('gera A1 a A20', () => {
    const sequencia = gerarSequencia('A', 1, 20);

    expect(sequencia).toHaveLength(20);
    expect(sequencia[0].valor).toBe('A1');
    expect(sequencia[19].valor).toBe('A20');
  });

  it('rejeita fim menor que início', () => {
    expect(() => gerarSequencia('A', 20, 1)).toThrow(SequenciaInvalidaError);
  });

  it('rejeita prefixo vazio ou fora de A-K', () => {
    expect(() => gerarSequencia('', 1, 10)).toThrow(SequenciaInvalidaError);
    expect(() => gerarSequencia('Z', 1, 10)).toThrow(SequenciaInvalidaError);
  });
});

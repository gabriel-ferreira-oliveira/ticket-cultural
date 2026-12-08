import { IdentificacaoAssentoInvalidaError } from './errors/identificacao-assento-invalida.error';

const IDENTIFICACAO_REGEX = /^([A-K]|IMP)0*([1-9]\d*)$/;

export class IdentificacaoAssento {
  private constructor(
    public readonly fila: string,
    public readonly numero: number,
  ) {}

  static criar(valor: string): IdentificacaoAssento {
    const normalizada = valor?.trim().toUpperCase();

    if (!normalizada) {
      throw new IdentificacaoAssentoInvalidaError(
        'A identificação do assento é obrigatória',
      );
    }

    const match = IDENTIFICACAO_REGEX.exec(normalizada);
    if (!match) {
      throw new IdentificacaoAssentoInvalidaError(
        'A identificação deve seguir o formato fileira + número, como C14',
      );
    }

    const fila = match[1];
    const numero = Number(match[2]);

    if (fila === 'IMP') {
      if (numero < 1 || numero > 2) {
        throw new IdentificacaoAssentoInvalidaError(
          'As poltronas de imprensa são IMP1 e IMP2',
        );
      }
      return new IdentificacaoAssento(fila, numero);
    }

    if (numero < 1 || numero > 39) {
      throw new IdentificacaoAssentoInvalidaError(
        'O número do assento deve estar entre 1 e 39',
      );
    }

    return new IdentificacaoAssento(fila, numero);
  }

  static dePartes(fila: string, numero: number): IdentificacaoAssento {
    return IdentificacaoAssento.criar(`${fila}${numero}`);
  }

  get valor(): string {
    return `${this.fila}${this.numero}`;
  }

  equals(outra: IdentificacaoAssento): boolean {
    return this.fila === outra.fila && this.numero === outra.numero;
  }
}

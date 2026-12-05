import { IdentificacaoAssento } from './identificacao-assento';
import { SequenciaInvalidaError } from './errors/sequencia-invalida.error';

export function gerarSequencia(
  prefixo: string,
  inicio: number,
  fim: number,
): IdentificacaoAssento[] {
  const fila = prefixo?.trim().toUpperCase();

  if (!fila || !/^[A-K]$/.test(fila)) {
    throw new SequenciaInvalidaError('O prefixo deve ser uma fileira de A a K');
  }

  if (
    !Number.isInteger(inicio) ||
    !Number.isInteger(fim) ||
    inicio < 1 ||
    fim < 1 ||
    inicio > 39 ||
    fim > 39
  ) {
    throw new SequenciaInvalidaError(
      'Os números inicial e final devem estar entre 1 e 39',
    );
  }

  if (fim < inicio) {
    throw new SequenciaInvalidaError(
      'O número final deve ser maior ou igual ao inicial',
    );
  }

  return Array.from({ length: fim - inicio + 1 }, (_, indice) =>
    IdentificacaoAssento.dePartes(fila, inicio + indice),
  );
}

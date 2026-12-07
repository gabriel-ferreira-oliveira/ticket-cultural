export class SequenciaComConflitosError extends Error {
  constructor(public readonly conflitos: string[]) {
    super(`Já existem assentos com as identificações: ${conflitos.join(', ')}`);
    this.name = 'SequenciaComConflitosError';
  }
}

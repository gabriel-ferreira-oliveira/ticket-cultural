export class SequenciaInvalidaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SequenciaInvalidaError';
  }
}

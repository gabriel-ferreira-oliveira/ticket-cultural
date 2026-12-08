export class BloqueioEscopoInvalidoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BloqueioEscopoInvalidoError';
  }
}

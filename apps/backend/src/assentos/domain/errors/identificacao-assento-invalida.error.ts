export class IdentificacaoAssentoInvalidaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IdentificacaoAssentoInvalidaError';
  }
}

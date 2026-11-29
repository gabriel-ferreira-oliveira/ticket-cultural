export class TokenRecuperacaoInvalidoError extends Error {
  constructor() {
    super('Token inválido ou expirado');
    this.name = 'TokenRecuperacaoInvalidoError';
  }
}

export class CodigoRecuperacaoInvalidoError extends Error {
  constructor() {
    super('Código de recuperação inválido.');
    this.name = 'CodigoRecuperacaoInvalidoError';
  }
}

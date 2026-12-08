export class AssentoNaoEncontradoError extends Error {
  constructor() {
    super('Assento não encontrado');
    this.name = 'AssentoNaoEncontradoError';
  }
}

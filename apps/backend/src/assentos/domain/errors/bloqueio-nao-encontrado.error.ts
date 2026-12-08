export class BloqueioNaoEncontradoError extends Error {
  constructor() {
    super('Bloqueio não encontrado');
    this.name = 'BloqueioNaoEncontradoError';
  }
}

export class BloqueioJaExisteError extends Error {
  constructor(assentoIds: string[]) {
    super(
      `Já existe bloqueio ativo para os assentos: ${assentoIds.join(', ')}`,
    );
    this.name = 'BloqueioJaExisteError';
  }
}

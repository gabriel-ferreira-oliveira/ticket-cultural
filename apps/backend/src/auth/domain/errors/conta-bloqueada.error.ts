export class ContaBloqueadaError extends Error {
  constructor(public readonly bloqueadoAte: Date) {
    super('Limite de tentativas excedido. Tente novamente em 10 minutos.');
    this.name = 'ContaBloqueadaError';
  }
}

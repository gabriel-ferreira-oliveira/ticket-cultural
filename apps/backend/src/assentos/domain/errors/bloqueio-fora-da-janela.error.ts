export class BloqueioForaDaJanelaError extends Error {
  constructor() {
    super('O evento já começou; o bloqueio não pode ser encerrado');
    this.name = 'BloqueioForaDaJanelaError';
  }
}

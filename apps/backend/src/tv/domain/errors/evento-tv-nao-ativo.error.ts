export class EventoTvNaoAtivoError extends Error {
  constructor(message = 'Não há evento ativo para a TV') {
    super(message);
    this.name = 'EventoTvNaoAtivoError';
  }
}

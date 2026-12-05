export class EventoInvalidoError extends Error {
  constructor(message = 'Evento não encontrado ou não está no futuro') {
    super(message);
    this.name = 'EventoInvalidoError';
  }
}

export class DestaqueLimiteError extends Error {
  constructor(message = 'O destaque permite no máximo 5 assentos') {
    super(message);
    this.name = 'DestaqueLimiteError';
  }
}

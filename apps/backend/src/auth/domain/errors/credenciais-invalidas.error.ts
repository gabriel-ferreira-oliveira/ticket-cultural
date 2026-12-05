export class CredenciaisInvalidasError extends Error {
  constructor() {
    super('E-mail/senha não confere');
    this.name = 'CredenciaisInvalidasError';
  }
}

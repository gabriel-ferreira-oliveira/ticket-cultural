export class DestaqueRateLimitError extends Error {
  constructor(message = 'Muitas atualizações de destaque em pouco tempo') {
    super(message);
    this.name = 'DestaqueRateLimitError';
  }
}

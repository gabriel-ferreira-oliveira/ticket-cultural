export class AssentoTemIngressoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AssentoTemIngressoError';
  }
}

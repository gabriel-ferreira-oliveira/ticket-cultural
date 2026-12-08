export class SenhasNaoCoincidemError extends Error {
  constructor() {
    super('As senhas informadas não coincidem.');
    this.name = 'SenhasNaoCoincidemError';
  }
}

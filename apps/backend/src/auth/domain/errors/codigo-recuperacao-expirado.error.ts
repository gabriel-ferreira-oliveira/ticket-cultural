export class CodigoRecuperacaoExpiradoError extends Error {
  constructor() {
    super('Código de recuperação expirado! Solicite novo código.');
    this.name = 'CodigoRecuperacaoExpiradoError';
  }
}

export class CodigoRecuperacaoTentativasExcedidasError extends Error {
  constructor() {
    super(
      'Código de recuperação incorreto! Não há mais tentativas restantes. Por favor, solicite um novo código.',
    );
    this.name = 'CodigoRecuperacaoTentativasExcedidasError';
  }
}

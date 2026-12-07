export class BloqueioVersaoConflitanteError extends Error {
  constructor() {
    super(
      'O bloqueio foi alterado por outro usuário. Recarregue e tente novamente.',
    );
    this.name = 'BloqueioVersaoConflitanteError';
  }
}

export class VersaoAssentoConflitanteError extends Error {
  constructor() {
    super(
      'O assento foi alterado por outro usuário. Recarregue e tente novamente.',
    );
    this.name = 'VersaoAssentoConflitanteError';
  }
}

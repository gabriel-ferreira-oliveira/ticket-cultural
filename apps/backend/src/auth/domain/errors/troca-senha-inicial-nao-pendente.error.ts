export class TrocaSenhaInicialNaoPendenteError extends Error {
  constructor() {
    super('Troca de senha inicial não está pendente para este usuário.');
    this.name = 'TrocaSenhaInicialNaoPendenteError';
  }
}

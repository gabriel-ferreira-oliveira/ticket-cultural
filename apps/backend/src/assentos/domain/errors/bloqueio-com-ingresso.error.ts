export class BloqueioComIngressoError extends Error {
  constructor(public readonly assentoIds: string[]) {
    super(
      `Não é possível bloquear: há ingresso válido para os assentos ${assentoIds.join(', ')}`,
    );
    this.name = 'BloqueioComIngressoError';
  }
}

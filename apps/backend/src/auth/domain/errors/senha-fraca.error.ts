import { mensagemSenhaForte } from '../../../common/domain/validators/senha.validator';

export class SenhaFracaError extends Error {
  constructor(public readonly faltantes: string[]) {
    super(mensagemSenhaForte(faltantes));
    this.name = 'SenhaFracaError';
  }
}

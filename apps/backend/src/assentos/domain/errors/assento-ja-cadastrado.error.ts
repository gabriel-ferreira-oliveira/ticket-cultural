export class AssentoJaCadastradoError extends Error {
  constructor(identificacao: string) {
    super(`Já existe assento cadastrado com a identificação ${identificacao}`);
    this.name = 'AssentoJaCadastradoError';
  }
}

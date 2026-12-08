export class DestaqueConflitoError extends Error {
  readonly assentos: string[];

  constructor(
    assentos: string[],
    message = 'Um ou mais assentos não estão disponíveis para destaque',
  ) {
    super(message);
    this.name = 'DestaqueConflitoError';
    this.assentos = assentos;
  }
}

export class UsuarioInativoError extends Error {
  constructor() {
    super('Conta aguardando liberação do administrador');
    this.name = 'UsuarioInativoError';
  }
}

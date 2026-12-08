export type CodigoErroUsuarioAdministracao =
  | 'USUARIO_NAO_ENCONTRADO'
  | 'ADMINISTRADOR_OBRIGATORIO'
  | 'AUTOALTERACAO_PROIBIDA'
  | 'CPF_PERFIL_RESTRITO'
  | 'ULTIMO_ADMINISTRADOR'
  | 'EMAIL_DUPLICADO'
  | 'CPF_DUPLICADO'
  | 'TELEFONE_DUPLICADO'
  | 'SENHA_ATUAL'
  | 'SENHAS_NAO_COINCIDEM';

export class UsuarioAdministracaoError extends Error {
  constructor(
    public readonly codigo: CodigoErroUsuarioAdministracao,
    message: string,
  ) {
    super(message);
    this.name = 'UsuarioAdministracaoError';
  }
}

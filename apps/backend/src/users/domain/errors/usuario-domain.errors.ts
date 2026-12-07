export type CodigoErroUsuario =
  | 'EMAIL_INVALIDO'
  | 'CPF_INVALIDO'
  | 'CEP_INVALIDO'
  | 'TELEFONE_INVALIDO'
  | 'SENHA_FRACA'
  | 'DADO_OBRIGATORIO'
  | 'DATA_NASCIMENTO_INVALIDA'
  | 'PERFIL_INVALIDO'
  | 'ID_INVALIDO'
  | 'EMAIL_DUPLICADO'
  | 'CPF_DUPLICADO'
  | 'TELEFONE_DUPLICADO';

export class UsuarioDomainError extends Error {
  constructor(
    public readonly codigo: CodigoErroUsuario,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = 'UsuarioDomainError';
  }
}

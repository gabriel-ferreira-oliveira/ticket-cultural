export type CodigoErroAlteracaoPerfil =
  | 'ADMINISTRADOR_OBRIGATORIO'
  | 'USUARIO_NAO_ENCONTRADO'
  | 'AUTOALTERACAO_PERFIL_PROIBIDA'
  | 'ULTIMO_ADMINISTRADOR_ATIVO';

export class ErroAlteracaoPerfil extends Error {
  constructor(
    public readonly codigo: CodigoErroAlteracaoPerfil,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = 'ErroAlteracaoPerfil';
  }
}

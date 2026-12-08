export interface UsuarioComSenha {
  id: number;
  email: string;
  nome: string;
  ativo: boolean;
  senha: string;
  exigeAlteracaoSenha: boolean;
}

export type UsuarioAutenticado = Omit<UsuarioComSenha, 'senha'>;

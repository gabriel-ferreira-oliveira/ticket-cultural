export interface UsuarioComSenha {
  id: string;
  email: string;
  nome: string;
  ativo: boolean;
  senha: string;
}

export type UsuarioAutenticado = Omit<UsuarioComSenha, 'senha'>;

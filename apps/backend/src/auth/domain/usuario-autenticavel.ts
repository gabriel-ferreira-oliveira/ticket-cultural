export interface UsuarioComSenha {
  id: number;
  email: string;
  nome: string;
  ativo: boolean;
  senha: string;
}

export type UsuarioAutenticado = Omit<UsuarioComSenha, 'senha'>;

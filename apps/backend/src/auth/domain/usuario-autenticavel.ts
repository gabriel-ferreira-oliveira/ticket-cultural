export interface UsuarioComSenha {
  id: number;
  email: string;
  nome: string;
  ativo: boolean;
  senha: string;
  exigeAlteracaoSenha: boolean;
  tentativasFalhas?: number;
  bloqueadoAte?: Date | null;
}

export type UsuarioAutenticado = Omit<
  UsuarioComSenha,
  'senha' | 'tentativasFalhas' | 'bloqueadoAte'
>;

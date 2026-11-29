export interface NovoUsuario {
  email: string;
  nome: string;
  senha: string;
}

export interface UsuarioCadastrado {
  id: string;
  email: string;
  nome: string;
  ativo: boolean;
}

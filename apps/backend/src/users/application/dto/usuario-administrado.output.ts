import type { PerfilCodigo } from '../../../perfis/domain/perfil-codigo';

export interface UsuarioAdministradoOutput {
  id: number;
  nomeCompleto: string;
  email: string;
  cpf: string;
  dataNascimento: string;
  telefone: string;
  cep: string;
  endereco: string;
  bairro: string;
  perfil: PerfilCodigo;
  ativo: boolean;
  senhaTrocada: boolean;
}

export type UsuarioResumoOutput = Pick<
  UsuarioAdministradoOutput,
  'id' | 'nomeCompleto' | 'email' | 'telefone' | 'perfil' | 'ativo'
> & { cpf?: string };

export interface ListaUsuariosOutput {
  dados: UsuarioResumoOutput[];
  total: number;
  pagina: number;
  limite: number;
}

export interface ConsultaUsuariosInput {
  pagina: number;
  limite: number;
  busca?: string;
  ativo?: boolean;
  incluirCpf?: boolean;
}

export type AtualizarUsuarioInput = Partial<
  Pick<
    UsuarioAdministradoOutput,
    | 'nomeCompleto'
    | 'email'
    | 'cpf'
    | 'dataNascimento'
    | 'telefone'
    | 'cep'
    | 'endereco'
    | 'bairro'
    | 'perfil'
  >
>;

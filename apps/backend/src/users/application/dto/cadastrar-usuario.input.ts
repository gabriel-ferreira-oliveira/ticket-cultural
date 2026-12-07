import type { PerfilCodigo } from '../../../perfis/domain/perfil-codigo';

export interface CadastrarUsuarioInput {
  nomeCompleto: string;
  email: string;
  cpf: string;
  dataNascimento: Date;
  telefone: string;
  cep: string;
  endereco: string;
  bairro: string;
  senha: string;
  perfil: PerfilCodigo;
}

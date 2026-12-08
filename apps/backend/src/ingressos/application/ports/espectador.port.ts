import type { AuthenticatedUser } from '../../../common/crud/crud.types';

export type NecessidadeOperacional =
  | 'CADEIRANTE'
  | 'OBESIDADE'
  | 'FISICA';

export interface DependenteResumo {
  id: number;
  nome: string;
  dataNascimento: Date;
  grauParentesco: string;
  necessidade: NecessidadeOperacional | null;
}

export interface EspectadorResumo {
  id: number;
  nome: string;
  cpf: string;
  dataNascimento: Date;
  ativo: boolean;
  necessidade: NecessidadeOperacional | null;
  dependentes: DependenteResumo[];
}

export interface CriarEspectadorRapidoInput {
  nome: string;
  cpf: string;
  dataNascimento: Date;
  telefone: string;
  email: string;
  cep: string;
  endereco: string;
  bairro: string;
  sexo?: string | null;
  necessidade?: NecessidadeOperacional | null;
}

export interface CriarDependenteInput {
  nome: string;
  dataNascimento: Date;
  grauParentesco: string;
  necessidade?: NecessidadeOperacional | null;
}

export interface EspectadorPort {
  buscarPorCpfOuNome(termo: string): Promise<EspectadorResumo[]>;
  buscarPorId(id: number): Promise<EspectadorResumo | null>;
  criarRapido(
    dados: CriarEspectadorRapidoInput,
    solicitante?: AuthenticatedUser | null,
  ): Promise<EspectadorResumo>;
  adicionarDependente(
    espectadorId: number,
    dados: CriarDependenteInput,
    solicitante?: AuthenticatedUser | null,
  ): Promise<DependenteResumo>;
}

export const ESPECTADOR_PORT = Symbol('ESPECTADOR_PORT');

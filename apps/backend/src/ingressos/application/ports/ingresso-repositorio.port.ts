import type { StatusIngresso } from '@repo/utils';
import type { Ingresso } from '../../entities/ingresso.entity';

export interface CriarIngressoInput {
  eventoId: string;
  eventoTitulo: string;
  eventoInicio: Date;
  eventoFim: Date;
  espectadorId: number;
  titularNome: string;
  titularCpf: string;
  numero: string;
  status: StatusIngresso;
  emitidoEm: Date;
  usuarioEmissorId: number;
  viasImpressas: number;
  ingressoOrigemId?: number | null;
}

export interface CancelarIngressoInput {
  motivo: string;
  usuarioId: number;
  agora: Date;
}

export interface IngressoRepositorioPort {
  criar(dados: CriarIngressoInput): Promise<Ingresso>;
  buscarPorId(id: number): Promise<Ingresso | null>;
  buscarComRelacoes(id: number): Promise<Ingresso | null>;
  buscarValidoPorTitular(
    eventoId: string,
    espectadorId: number,
  ): Promise<Ingresso | null>;
  buscarDependentesEmIngressosValidos(
    eventoId: string,
    dependenteIds: number[],
  ): Promise<number[]>;
  cancelar(
    id: number,
    versao: number,
    dados: CancelarIngressoInput,
  ): Promise<Ingresso | null>;
  incrementarVias(
    id: number,
    versao: number,
    usuarioId: number,
  ): Promise<Ingresso | null>;
}

export const INGRESSO_REPOSITORIO_PORT = Symbol('INGRESSO_REPOSITORIO_PORT');

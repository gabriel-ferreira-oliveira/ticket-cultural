import { TipoAssento } from '@repo/utils';

export interface AssentoRegistro {
  id: string;
  fila: string;
  numero: number;
  tipo: TipoAssento;
  preferencial: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  ultimoUsuarioId: number | null;
}

export interface NovoAssento {
  fila: string;
  numero: number;
  tipo: TipoAssento;
  preferencial: boolean;
  ultimoUsuarioId: number | null;
}

export interface AlteracaoAssento {
  fila?: string;
  numero?: number;
  tipo?: TipoAssento;
  preferencial?: boolean;
  version: number;
  ultimoUsuarioId: number | null;
}

export interface FiltroAssento {
  identificacao?: string;
  fila?: string;
  numero?: number;
  tipo?: TipoAssento;
}

export interface AssentoRepositorioPort {
  criar(dados: NovoAssento): Promise<AssentoRegistro>;
  criarEmLote(dados: NovoAssento[]): Promise<AssentoRegistro[]>;
  buscarPorId(id: string): Promise<AssentoRegistro | null>;
  carregarParaBloqueio(assentoIds: string[]): Promise<AssentoRegistro[]>;
  carregarParaEmissao(assentoIds: string[]): Promise<AssentoRegistro[]>;
  buscarPorIdentificacao(
    fila: string,
    numero: number,
  ): Promise<AssentoRegistro | null>;
  listar(
    filtro: FiltroAssento,
    page: number,
    limit: number,
  ): Promise<{ items: AssentoRegistro[]; total: number }>;
  atualizar(
    id: string,
    dados: AlteracaoAssento,
  ): Promise<AssentoRegistro | null>;
}

export const ASSENTO_REPOSITORIO_PORT = Symbol('ASSENTO_REPOSITORIO_PORT');

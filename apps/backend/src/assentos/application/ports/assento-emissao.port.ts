import type { TipoAssento } from '@repo/utils';

export interface AssentoEmissaoRegistro {
  id: string;
  fila: string;
  numero: number;
  tipo: TipoAssento;
  preferencial: boolean;
  bloqueado: boolean;
  ocupado: boolean;
}

export interface AssentoEmissaoPort {
  carregarParaEmissao(
    eventoId: string,
    assentoIds: string[],
  ): Promise<AssentoEmissaoRegistro[]>;
}

export const ASSENTO_EMISSAO_PORT = Symbol('ASSENTO_EMISSAO_PORT');

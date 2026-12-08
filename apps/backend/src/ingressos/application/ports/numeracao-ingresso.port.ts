export interface NumeracaoIngressoPort {
  proximoNumero(ano: number): Promise<string>;
}

export const NUMERACAO_INGRESSO_PORT = Symbol('NUMERACAO_INGRESSO_PORT');

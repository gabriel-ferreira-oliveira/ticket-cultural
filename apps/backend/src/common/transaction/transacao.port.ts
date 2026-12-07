export interface TransacaoPort {
  executar<T>(fn: () => Promise<T>): Promise<T>;
}

export const TRANSACAO_PORT = Symbol('TRANSACAO_PORT');

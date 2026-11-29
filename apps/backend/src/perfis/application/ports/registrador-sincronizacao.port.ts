export interface RegistradorSincronizacaoPort {
  log(mensagem: string): void;
}

export const REGISTRADOR_SINCRONIZACAO_PORT = Symbol(
  'REGISTRADOR_SINCRONIZACAO_PORT',
);

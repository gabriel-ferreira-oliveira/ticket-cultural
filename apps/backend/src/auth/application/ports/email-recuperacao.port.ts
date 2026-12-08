export type ResultadoEnvioEmail =
  | { enviado: true }
  | { enviado: false; erro: Error };

export interface EmailRecuperacaoPort {
  enviar(email: string, token: string): Promise<ResultadoEnvioEmail>;
}

export const EMAIL_RECUPERACAO_PORT = Symbol('EMAIL_RECUPERACAO_PORT');

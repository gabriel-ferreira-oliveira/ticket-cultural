export interface TokenRecuperacaoPort {
  generateToken(email: string): string;
  validateToken(token: string): string | null;
  deleteToken(token: string): void;
}

export const TOKEN_RECUPERACAO_PORT = Symbol('TOKEN_RECUPERACAO_PORT');

export interface GeradorHashSenhaPort {
  gerar(senha: string): Promise<string>;
}

export const GERADOR_HASH_SENHA_PORT = Symbol('GERADOR_HASH_SENHA_PORT');

export interface GeradorHashSenhaPort {
  gerar(senha: string): Promise<string>;
  comparar(senha: string, hash: string): Promise<boolean>;
}

export const GERADOR_HASH_SENHA_PORT = Symbol('GERADOR_HASH_SENHA_PORT');

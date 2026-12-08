export interface ComparadorSenhaPort {
  comparar(senhaTextoPlano: string, senhaHash: string): Promise<boolean>;
}

export const COMPARADOR_SENHA_PORT = Symbol('COMPARADOR_SENHA_PORT');

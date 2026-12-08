import { UsuarioTrocaSenhaInicial } from '../../domain/usuario-troca-senha';

export interface TrocaSenhaPrimeiroAcessoPort {
  buscaParaTrocaInicial(
    userId: number,
  ): Promise<UsuarioTrocaSenhaInicial | null>;
  trocarSenhaPrimeiroAcesso(
    userId: number,
    senhaHash: string,
  ): Promise<boolean>;
}

export const TROCA_SENHA_PRIMEIRO_ACESSO_PORT = Symbol(
  'TROCA_SENHA_PRIMEIRO_ACESSO_PORT',
);

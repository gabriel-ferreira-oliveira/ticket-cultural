import { UsuarioTrocaSenhaInicial } from "../../domain/usuario-troca-senha";

export interface TrocaSenhaPrimeiroAcessoPort {
    buscaParaTrocaInicial(userId: string): Promise<UsuarioTrocaSenhaInicial | null>;
    trocarSenhaPrimeiroAcesso(userId: string, senhaHash: string): Promise<boolean>;
}

export const TROCA_SENHA_PRIMEIRO_ACESSO_PORT = Symbol(
    'TROCA_SENHA_PRIMEIRO_ACESSO_PORT',
);
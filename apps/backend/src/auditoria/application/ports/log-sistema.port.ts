export interface FalhaRegistroAcesso {
  evento:
    | 'FALHA_AO_REGISTRAR_ACESSO_NEGADO'
    | 'FALHA_AO_CONSULTAR_EVENTO_ATIVO';
  tipoErro: string;
}

export interface LogSistemaPort {
  registrarFalha(registro: FalhaRegistroAcesso): Promise<void>;
}

export const LOG_SISTEMA_PORT = Symbol('LOG_SISTEMA_PORT');

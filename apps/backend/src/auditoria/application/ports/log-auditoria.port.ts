export interface RegistroDeAuditoria {
  usuarioResponsavelId: number;
  entidade: string;
  entidadeId: number;
  acao:
    | 'CREATE'
    | 'UPDATE'
    | 'SOFT_DELETE'
    | 'PROFILE_CHANGE'
    | 'CPF_CORRECTION';
  campo?: string;
  valorAnterior?: string | null;
  valorNovo?: string | null;
}

export interface LogAuditoriaPort {
  registrar(registro: RegistroDeAuditoria): Promise<void>;
}

export const LOG_AUDITORIA_PORT = Symbol('LOG_AUDITORIA_PORT');

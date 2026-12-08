export interface RegistroAuditoria {
  usuarioId: number | null;
  acao: string;
  recurso: string;
  recursoId: string;
  valoresAnteriores?: unknown;
  valoresNovos?: unknown;
  correlationId?: string;
}

export interface AuditoriaPort {
  registrar(registro: RegistroAuditoria): Promise<void>;
}

export const AUDITORIA_PORT = Symbol('AUDITORIA_PORT');

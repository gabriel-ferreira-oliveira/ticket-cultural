import type { EventoAcesso } from '../../domain/evento-acesso';

export interface RegistroAcessoNegado {
  usuarioId: string | number;
  dataHora: Date;
  funcionalidadeTentada: string;
  origem: string;
}

export interface RegistroAcesso {
  usuarioId?: number | null;
  email: string;
  evento: EventoAcesso;
  origem?: string | null;
  userAgent?: string | null;
  detalhe?: string | null;
}

export interface LogAcessoPort {
  registrarAcessoNegado(registro: RegistroAcessoNegado): Promise<void>;
  registrarEvento(registro: RegistroAcesso): Promise<void>;
}

export const LOG_ACESSO_PORT = Symbol('LOG_ACESSO_PORT');

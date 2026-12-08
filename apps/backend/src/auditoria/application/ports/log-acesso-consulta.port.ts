import type { EventoAcesso } from '../../domain/evento-acesso';

export interface ConsultaLogsAcesso {
  pagina: number;
  limite: number;
}

export interface LogAcessoResumo {
  id: string;
  usuarioId: number | null;
  email: string;
  evento: EventoAcesso;
  origem: string | null;
  userAgent: string | null;
  detalhe: string | null;
  createdAt: Date;
}

export interface ListaLogsAcesso {
  dados: LogAcessoResumo[];
  total: number;
  pagina: number;
  limite: number;
}

export interface LogAcessoConsultaPort {
  listar(input: ConsultaLogsAcesso): Promise<ListaLogsAcesso>;
}

export const LOG_ACESSO_CONSULTA_PORT = Symbol('LOG_ACESSO_CONSULTA_PORT');

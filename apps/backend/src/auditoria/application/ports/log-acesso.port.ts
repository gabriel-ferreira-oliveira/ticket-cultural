export interface RegistroAcessoNegado {
  usuarioId: string | number;
  dataHora: Date;
  funcionalidadeTentada: string;
  origem: string;
}

export interface LogAcessoPort {
  registrarAcessoNegado(registro: RegistroAcessoNegado): Promise<void>;
}

export const LOG_ACESSO_PORT = Symbol('LOG_ACESSO_PORT');

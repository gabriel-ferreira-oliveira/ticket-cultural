export interface CodigoRecuperacao {
  id: string;
  usuarioId: number;
  codigoHash: string;
  expiraEm: Date;
  tentativas: number;
  usadoEm: Date | null;
}

export interface RecuperacaoSenhaPort {
  invalidarAtivos(usuarioId: number): Promise<void>;
  criar(usuarioId: number, codigoHash: string, expiraEm: Date): Promise<void>;
  buscarAtivo(usuarioId: number): Promise<CodigoRecuperacao | null>;
  incrementarTentativas(id: string): Promise<number>;
  marcarUsado(id: string): Promise<void>;
}

export const RECUPERACAO_SENHA_PORT = Symbol('RECUPERACAO_SENHA_PORT');

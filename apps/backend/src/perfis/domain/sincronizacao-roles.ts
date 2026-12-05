export interface AcaoSincronizacao {
  id: string;
  acao: string;
  funcionalidadeId: string;
  funcionalidadeNome: string;
  deletedAt: Date | null;
}

export interface FuncionalidadeSincronizacao {
  id: string;
  nome: string;
  deletedAt: Date | null;
  acoes: AcaoSincronizacao[];
}

export interface PerfilSincronizacao {
  id: string;
  nome: string;
  acaoIds: string[];
}

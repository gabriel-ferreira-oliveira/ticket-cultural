export interface AcaoCatalogo {
  id: string;
  acao: string;
  role: string;
}

export interface FuncionalidadeCatalogo {
  id: string;
  nome: string;
  acoes: AcaoCatalogo[];
}

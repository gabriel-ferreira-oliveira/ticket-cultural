export interface UsuarioAtivado {
  id: string;
  email: string;
  nome: string;
  ativo: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  ultimoUsuarioId: string | null;
}

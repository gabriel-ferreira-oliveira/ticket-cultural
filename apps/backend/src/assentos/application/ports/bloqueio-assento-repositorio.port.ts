import type { AbrangenciaBloqueio, MotivoBloqueio } from '@repo/utils';

export interface BloqueioRegistro {
  id: string;
  assentoId: string;
  eventoId: string | null;
  motivo: MotivoBloqueio;
  abrangencia: AbrangenciaBloqueio;
  observacao: string | null;
  usuarioId: string;
  bloqueadoEm: Date;
  desbloqueadoEm: Date | null;
  usuarioDesbloqueioId: string | null;
  version: number;
}

export interface NovoBloqueio {
  assentoId: string;
  eventoId: string | null;
  motivo: MotivoBloqueio;
  abrangencia: AbrangenciaBloqueio;
  observacao: string | null;
  usuarioId: string;
  bloqueadoEm: Date;
}

export interface AlteracaoBloqueio {
  motivo?: MotivoBloqueio;
  abrangencia?: AbrangenciaBloqueio;
  eventoId?: string | null;
  observacao?: string | null;
  version: number;
}

export interface FiltroBloqueioListagem {
  eventoId?: string;
  assentoId?: string;
  ativo?: boolean;
}

export interface BloqueioAssentoRepositorioPort {
  criarEmLote(dados: NovoBloqueio[]): Promise<BloqueioRegistro[]>;
  buscarPorId(id: string): Promise<BloqueioRegistro | null>;
  listarAtivosPorAssentoIds(assentoIds: string[]): Promise<BloqueioRegistro[]>;
  listarVigentes(eventoId: string): Promise<BloqueioRegistro[]>;
  listar(
    filtro: FiltroBloqueioListagem,
    page: number,
    limit: number,
  ): Promise<{ items: BloqueioRegistro[]; total: number }>;
  atualizar(
    id: string,
    dados: AlteracaoBloqueio,
  ): Promise<BloqueioRegistro | null>;
  desbloquear(
    id: string,
    usuarioId: string,
    quando: Date,
  ): Promise<BloqueioRegistro | null>;
}

export const BLOQUEIO_REPOSITORIO_PORT = Symbol('BLOQUEIO_REPOSITORIO_PORT');

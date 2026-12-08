import type { IngressoDependente } from '../../entities/ingresso-dependente.entity';

export interface CriarIngressoDependenteInput {
  ingressoId: number;
  dependenteId: number;
  dependenteNome: string;
  grauParentesco?: string | null;
  usuarioId: number;
}

export interface IngressoDependenteRepositorioPort {
  criar(dados: CriarIngressoDependenteInput): Promise<IngressoDependente>;
}

export const INGRESSO_DEPENDENTE_REPOSITORIO_PORT = Symbol(
  'INGRESSO_DEPENDENTE_REPOSITORIO_PORT',
);

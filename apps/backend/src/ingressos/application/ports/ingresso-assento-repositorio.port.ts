import type { StatusIngresso, TipoAssento } from '@repo/utils';
import type { IngressoAssento } from '../../entities/ingresso-assento.entity';

export interface CriarIngressoAssentoInput {
  ingressoId: number;
  eventoId: string;
  assentoId: string;
  assentoIdentificacao: string;
  assentoTipo: TipoAssento;
  ingressoDependenteId?: number | null;
  status: StatusIngresso;
  usuarioId: number;
}

export interface IngressoAssentoRepositorioPort {
  criar(dados: CriarIngressoAssentoInput): Promise<IngressoAssento>;
  cancelarPorIngresso(ingressoId: number, usuarioId: number): Promise<number>;
}

export const INGRESSO_ASSENTO_REPOSITORIO_PORT = Symbol(
  'INGRESSO_ASSENTO_REPOSITORIO_PORT',
);

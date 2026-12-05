import { AssentoDetalheDto, AssentoDto, PageResult } from '@repo/utils';
import { AssentoDetalhado } from '../../../application/use-cases/detalhar-assento.use-case';
import {
  AssentoComSituacao,
  ListarAssentosResultado,
} from '../../../application/use-cases/listar-assentos.use-case';

export function toAssentoDto(assento: AssentoComSituacao): AssentoDto {
  return {
    id: assento.id,
    fila: assento.fila,
    numero: assento.numero,
    identificacao: `${assento.fila}${assento.numero}`,
    tipo: assento.tipo,
    preferencial: assento.preferencial,
    ...(assento.situacao ? { situacao: assento.situacao } : {}),
    version: assento.version,
    createdAt: assento.createdAt.toISOString(),
    updatedAt: assento.updatedAt.toISOString(),
    ultimoUsuarioId: assento.ultimoUsuarioId,
  };
}

export function toAssentoDetalheDto(
  detalhe: AssentoDetalhado,
): AssentoDetalheDto {
  return {
    ...toAssentoDto(detalhe.assento),
    temIngresso: detalhe.temIngresso,
    temIngressoFuturo: detalhe.temIngressoFuturo,
  };
}

export function toAssentoPage(
  resultado: ListarAssentosResultado,
): PageResult<AssentoDto> {
  return {
    items: resultado.items.map(toAssentoDto),
    total: resultado.total,
    page: resultado.page,
    limit: resultado.limit,
  };
}

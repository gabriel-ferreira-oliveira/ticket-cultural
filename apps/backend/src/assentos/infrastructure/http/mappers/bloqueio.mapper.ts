import type { BloqueioDto } from '@repo/utils';
import { BloqueioRegistro } from '../../../application/ports/bloqueio-assento-repositorio.port';

export function toBloqueioDto(bloqueio: BloqueioRegistro): BloqueioDto {
  return {
    id: bloqueio.id,
    assentoId: bloqueio.assentoId,
    eventoId: bloqueio.eventoId,
    motivo: bloqueio.motivo,
    abrangencia: bloqueio.abrangencia,
    observacao: bloqueio.observacao,
    usuarioId: bloqueio.usuarioId,
    bloqueadoEm: bloqueio.bloqueadoEm.toISOString(),
    desbloqueadoEm: bloqueio.desbloqueadoEm
      ? bloqueio.desbloqueadoEm.toISOString()
      : null,
    usuarioDesbloqueioId: bloqueio.usuarioDesbloqueioId,
    version: bloqueio.version,
  };
}

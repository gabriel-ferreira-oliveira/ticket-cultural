import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES } from '@repo/utils';
import { BusinessException } from '../../../../common/exceptions/business.exception';
import { DestaqueConflitoError } from '../../../domain/errors/destaque-conflito.error';
import { DestaqueLimiteError } from '../../../domain/errors/destaque-limite.error';
import { DestaqueRateLimitError } from '../../../domain/errors/destaque-rate-limit.error';
import { EventoTvNaoAtivoError } from '../../../domain/errors/evento-tv-nao-ativo.error';

export function mapearErroTv(erro: unknown): Error {
  if (erro instanceof BusinessException) {
    return erro;
  }
  if (erro instanceof DestaqueLimiteError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.TV_HIGHLIGHT_LIMIT,
      HttpStatus.BAD_REQUEST,
    );
  }
  if (erro instanceof DestaqueConflitoError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.TV_HIGHLIGHT_CONFLICT,
      HttpStatus.CONFLICT,
      erro.assentos.map((assento) => ({
        field: assento,
        message: 'Assento indisponível para destaque',
      })),
    );
  }
  if (erro instanceof EventoTvNaoAtivoError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.TV_EVENT_NOT_ACTIVE,
      HttpStatus.CONFLICT,
    );
  }
  if (erro instanceof DestaqueRateLimitError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.TV_RATE_LIMITED,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
  return erro instanceof Error ? erro : new Error(String(erro));
}

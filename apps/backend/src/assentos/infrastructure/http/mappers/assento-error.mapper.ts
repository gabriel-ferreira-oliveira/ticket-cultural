import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES } from '@repo/utils';
import { BusinessException } from '../../../../common/exceptions/business.exception';
import { AssentoJaCadastradoError } from '../../../domain/errors/assento-ja-cadastrado.error';
import { AssentoNaoEncontradoError } from '../../../domain/errors/assento-nao-encontrado.error';
import { AssentoTemIngressoError } from '../../../domain/errors/assento-tem-ingresso.error';
import { BloqueioComIngressoError } from '../../../domain/errors/bloqueio-com-ingresso.error';
import { BloqueioEscopoInvalidoError } from '../../../domain/errors/bloqueio-escopo-invalido.error';
import { BloqueioForaDaJanelaError } from '../../../domain/errors/bloqueio-fora-da-janela.error';
import { BloqueioJaExisteError } from '../../../domain/errors/bloqueio-ja-existe.error';
import { BloqueioNaoEncontradoError } from '../../../domain/errors/bloqueio-nao-encontrado.error';
import { BloqueioVersaoConflitanteError } from '../../../domain/errors/bloqueio-versao-conflitante.error';
import { EventoInvalidoError } from '../../../domain/errors/evento-invalido.error';
import { IdentificacaoAssentoInvalidaError } from '../../../domain/errors/identificacao-assento-invalida.error';
import { SequenciaComConflitosError } from '../../../domain/errors/sequencia-com-conflitos.error';
import { SequenciaInvalidaError } from '../../../domain/errors/sequencia-invalida.error';
import { VersaoAssentoConflitanteError } from '../../../domain/errors/versao-assento-conflitante.error';

export function mapearErroAssento(erro: unknown): Error {
  if (erro instanceof BusinessException) {
    return erro;
  }

  if (erro instanceof IdentificacaoAssentoInvalidaError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.SEAT_INVALID_IDENTIFICATION,
      HttpStatus.BAD_REQUEST,
      'identificacao',
    );
  }

  if (erro instanceof SequenciaInvalidaError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.SEQUENCE_INVALID_RANGE,
      HttpStatus.BAD_REQUEST,
    );
  }

  if (erro instanceof AssentoJaCadastradoError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.SEAT_IDENTIFICATION_EXISTS,
      HttpStatus.CONFLICT,
      'identificacao',
    );
  }

  if (erro instanceof SequenciaComConflitosError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.SEAT_IDENTIFICATION_EXISTS,
      HttpStatus.CONFLICT,
      erro.conflitos.map((identificacao) => ({
        field: identificacao,
        message: 'Identificação já cadastrada',
      })),
    );
  }

  if (erro instanceof AssentoNaoEncontradoError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.SEAT_NOT_FOUND,
      HttpStatus.NOT_FOUND,
    );
  }

  if (erro instanceof AssentoTemIngressoError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.SEAT_HAS_TICKET,
      HttpStatus.CONFLICT,
    );
  }

  if (erro instanceof VersaoAssentoConflitanteError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.OPTIMISTIC_LOCK_CONFLICT,
      HttpStatus.CONFLICT,
    );
  }

  if (erro instanceof EventoInvalidoError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.EVENT_NOT_FOUND,
      HttpStatus.NOT_FOUND,
    );
  }

  if (erro instanceof BloqueioComIngressoError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.BLOCK_TICKET_IN_SCOPE,
      HttpStatus.CONFLICT,
      erro.assentoIds.map((assentoId) => ({
        field: assentoId,
        message: 'Assento com ingresso válido no escopo',
      })),
    );
  }

  if (erro instanceof BloqueioJaExisteError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.BLOCK_ALREADY_EXISTS,
      HttpStatus.CONFLICT,
    );
  }

  if (erro instanceof BloqueioNaoEncontradoError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.BLOCK_NOT_FOUND,
      HttpStatus.NOT_FOUND,
    );
  }

  if (erro instanceof BloqueioForaDaJanelaError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.BLOCK_OUTSIDE_WINDOW,
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }

  if (erro instanceof BloqueioEscopoInvalidoError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.BLOCK_INVALID_SCOPE,
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }

  if (erro instanceof BloqueioVersaoConflitanteError) {
    return new BusinessException(
      erro.message,
      ERROR_CODES.BLOCK_STALE_VERSION,
      HttpStatus.CONFLICT,
    );
  }

  return erro instanceof Error ? erro : new Error(String(erro));
}

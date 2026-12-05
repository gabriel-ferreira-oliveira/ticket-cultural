import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES } from '@repo/utils';
import { BusinessException } from '../../../../common/exceptions/business.exception';
import { AssentoJaCadastradoError } from '../../../domain/errors/assento-ja-cadastrado.error';
import { AssentoNaoEncontradoError } from '../../../domain/errors/assento-nao-encontrado.error';
import { AssentoTemIngressoError } from '../../../domain/errors/assento-tem-ingresso.error';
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

  return erro instanceof Error ? erro : new Error(String(erro));
}

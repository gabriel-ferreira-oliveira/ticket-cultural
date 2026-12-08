import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

/** Não expõe nem registra detalhes de linhas com dados pessoais ou sensíveis. */
@Catch(QueryFailedError)
export class ErroPersistenciaEspectadorFilter implements ExceptionFilter {
  catch(erro: QueryFailedError, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const resposta = http.getResponse<Response>();
    const requisicao = http.getRequest<Request>();
    const codigo = (erro.driverError as { code?: unknown } | undefined)?.code;
    const conflito = codigo === '23505' || codigo === '23503';
    const statusCode = conflito ? 409 : 500;
    resposta.status(statusCode).json({
      statusCode,
      error: conflito ? 'RESOURCE_CONFLICT' : 'INTERNAL_ERROR',
      message: conflito
        ? 'Não foi possível concluir devido a um conflito de dados.'
        : 'Não foi possível concluir a operação.',
      path: (requisicao.url ?? '').split('?')[0],
      timestamp: new Date().toISOString(),
    });
  }
}

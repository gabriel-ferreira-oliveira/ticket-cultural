import { Logger } from '@nestjs/common';
import { BusinessException } from '../common/exceptions/business.exception';
import { EventoAtivoController } from './evento-ativo.controller';
import type { ResultadoEventoAtivo } from './application/use-cases/consultar-evento-ativo.use-case';
import { ConsultarEventoAtivoUseCase } from './application/use-cases/consultar-evento-ativo.use-case';

describe('EventoAtivoController', () => {
  it('retorna o resultado do caso de uso', async () => {
    const resultado: ResultadoEventoAtivo = {
      eventoAtivo: null,
      proximoEvento: null,
    };
    const useCase = {
      executar: jest.fn().mockResolvedValue(resultado),
    };
    const logSistema = { registrarFalha: jest.fn().mockResolvedValue(undefined) };
    const controller = new EventoAtivoController(
      useCase as unknown as ConsultarEventoAtivoUseCase,
      logSistema,
    );

    await expect(controller.consultar()).resolves.toEqual(resultado);
    expect(useCase.executar).toHaveBeenCalledTimes(1);
  });

  it('propaga conflito de janelas sem convertê-lo em consulta vazia', async () => {
    const conflito = new BusinessException(
      'Há mais de um evento ativo.',
      'EVENTOS_ATIVOS_SOBREPOSTOS',
      409,
    );
    const useCase = {
      executar: jest.fn().mockRejectedValue(conflito),
    };
    const logSistema = { registrarFalha: jest.fn().mockResolvedValue(undefined) };
    const controller = new EventoAtivoController(
      useCase as unknown as ConsultarEventoAtivoUseCase,
      logSistema,
    );

    await expect(controller.consultar()).rejects.toBe(conflito);
    expect(logSistema.registrarFalha).toHaveBeenCalledWith({
      evento: 'FALHA_AO_CONSULTAR_EVENTO_ATIVO',
      tipoErro: 'BusinessException',
    });
  });

  it('preserva a falha da consulta se o registro do erro também falhar', async () => {
    const falhaOriginal = new Error('falha de consulta');
    const logError = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const useCase = {
      executar: jest.fn().mockRejectedValue(falhaOriginal),
    };
    const logSistema = {
      registrarFalha: jest.fn().mockRejectedValue(new Error('falha de log')),
    };
    const controller = new EventoAtivoController(
      useCase as unknown as ConsultarEventoAtivoUseCase,
      logSistema,
    );

    await expect(controller.consultar()).rejects.toBe(falhaOriginal);
    logError.mockRestore();
  });
});

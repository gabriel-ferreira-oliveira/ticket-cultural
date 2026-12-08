import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../../../../common/exceptions/business.exception';
import type { ConsultarEventoAtivoUseCase } from '../../../../evento/application/use-cases/consultar-evento-ativo.use-case';
import type { ConsultarMapa } from '../../../application/use-cases/consultar-mapa.use-case';
import { EventoAtivoMapaController } from './evento-ativo-mapa.controller';

function garantirBusinessException(erro: unknown): BusinessException {
  if (!(erro instanceof BusinessException)) {
    throw new Error('Esperava uma BusinessException.');
  }
  return erro;
}

describe('EventoAtivoMapaController', () => {
  it('retorna o mapa apenas para o evento ativo', async () => {
    const mapa = { eventoId: 'evento-ativo', assentos: [] };
    const consultarEventoAtivo = {
      executar: jest.fn().mockResolvedValue({
        eventoAtivo: {
          evento: { id: 'evento-ativo' },
          encerraEm: new Date(),
        },
        proximoEvento: null,
      }),
    };
    const consultarMapa = {
      montarMapa: jest.fn().mockResolvedValue(mapa),
    };
    const controller = new EventoAtivoMapaController(
      consultarEventoAtivo as unknown as ConsultarEventoAtivoUseCase,
      consultarMapa as unknown as ConsultarMapa,
    );

    await expect(controller.mapa('evento-ativo')).resolves.toBe(mapa);
    expect(consultarMapa.montarMapa).toHaveBeenCalledWith('evento-ativo');
  });

  it('recusa mapa para evento diferente do ativo', async () => {
    const consultarEventoAtivo = {
      executar: jest.fn().mockResolvedValue({
        eventoAtivo: {
          evento: { id: 'evento-ativo' },
          encerraEm: new Date(),
        },
        proximoEvento: null,
      }),
    };
    const consultarMapa = { montarMapa: jest.fn() };
    const controller = new EventoAtivoMapaController(
      consultarEventoAtivo as unknown as ConsultarEventoAtivoUseCase,
      consultarMapa as unknown as ConsultarMapa,
    );

    const erro = garantirBusinessException(
      await controller.mapa('outro-evento').catch((error: unknown) => error),
    );
    expect(erro.code).toBe('EVENTO_NAO_ATIVO');
    expect(erro.getStatus()).toBe(HttpStatus.CONFLICT);
    expect(consultarMapa.montarMapa).not.toHaveBeenCalled();
  });

  it('recusa mapa quando não há evento ativo', async () => {
    const consultarEventoAtivo = {
      executar: jest.fn().mockResolvedValue({
        eventoAtivo: null,
        proximoEvento: null,
      }),
    };
    const consultarMapa = { montarMapa: jest.fn() };
    const controller = new EventoAtivoMapaController(
      consultarEventoAtivo as unknown as ConsultarEventoAtivoUseCase,
      consultarMapa as unknown as ConsultarMapa,
    );

    const erro = garantirBusinessException(
      await controller
        .mapa('evento-inexistente')
        .catch((error: unknown) => error),
    );
    expect(erro.code).toBe('EVENTO_NAO_ATIVO');
    expect(erro.getStatus()).toBe(HttpStatus.CONFLICT);
  });
});

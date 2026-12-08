import { HttpStatus } from '@nestjs/common';
import { ERROR_CODES } from '@repo/utils';
import { TvDestaqueController } from './tv-destaque.controller';
import type { DestacarAssentos } from '../../../application/use-cases/destacar-assentos.use-case';
import type { RemoverDestaque } from '../../../application/use-cases/remover-destaque.use-case';
import { BusinessException } from '../../../../common/exceptions/business.exception';
import { DestaqueConflitoError } from '../../../domain/errors/destaque-conflito.error';
import { DestaqueLimiteError } from '../../../domain/errors/destaque-limite.error';
import { DestaqueRateLimitError } from '../../../domain/errors/destaque-rate-limit.error';
import { EventoTvNaoAtivoError } from '../../../domain/errors/evento-tv-nao-ativo.error';

const eventoId = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const usuario = { id: 1, email: 'u1@ueg.br', nome: 'Guichê 1' };
const dto = { assentoIds: ['D6'] };

function criarController() {
  const destacar = { executar: jest.fn() };
  const remover = { executar: jest.fn() };
  const controller = new TvDestaqueController(
    destacar as unknown as DestacarAssentos,
    remover as unknown as RemoverDestaque,
  );
  return { controller, destacar, remover };
}

describe('TvDestaqueController', () => {
  it('publica o destaque do usuário autenticado', async () => {
    const { controller, destacar } = criarController();
    destacar.executar.mockResolvedValue({ mudou: true });
    await controller.atualizar(eventoId, dto, usuario);
    expect(destacar.executar).toHaveBeenCalledWith(
      String(usuario.id),
      eventoId,
      dto.assentoIds,
    );
  });

  it('limpa o destaque do usuário autenticado', async () => {
    const { controller, remover } = criarController();
    remover.executar.mockResolvedValue(undefined);
    await controller.limpar(eventoId, usuario);
    expect(remover.executar).toHaveBeenCalledWith(String(usuario.id), eventoId);
  });

  it('responde 401 sem usuário', async () => {
    const { controller } = criarController();
    const erro = await capturarErro(() =>
      controller.atualizar(eventoId, dto, null),
    );
    expect(erro).toBeInstanceOf(BusinessException);
    expect((erro as BusinessException).getStatus()).toBe(
      HttpStatus.UNAUTHORIZED,
    );
  });

  it('mapeia conflito para 409', async () => {
    const { controller, destacar } = criarController();
    destacar.executar.mockRejectedValue(new DestaqueConflitoError(['B16']));
    const erro = await capturarErro(() =>
      controller.atualizar(eventoId, dto, usuario),
    );
    expect(erro).toBeInstanceOf(BusinessException);
    expect((erro as BusinessException).getStatus()).toBe(HttpStatus.CONFLICT);
    expect((erro as BusinessException).code).toBe(
      ERROR_CODES.TV_HIGHLIGHT_CONFLICT,
    );
  });

  it('mapeia limite para 400', async () => {
    const { controller, destacar } = criarController();
    destacar.executar.mockRejectedValue(new DestaqueLimiteError());
    await expect(
      controller.atualizar(eventoId, dto, usuario),
    ).rejects.toMatchObject({
      code: ERROR_CODES.TV_HIGHLIGHT_LIMIT,
    });
  });

  it('mapeia evento inativo para 409', async () => {
    const { controller, destacar } = criarController();
    destacar.executar.mockRejectedValue(new EventoTvNaoAtivoError());
    await expect(
      controller.atualizar(eventoId, dto, usuario),
    ).rejects.toMatchObject({
      code: ERROR_CODES.TV_EVENT_NOT_ACTIVE,
    });
  });

  it('mapeia excesso de requisições para 429', async () => {
    const { controller, destacar } = criarController();
    destacar.executar.mockRejectedValue(new DestaqueRateLimitError());
    const erro = await capturarErro(() =>
      controller.atualizar(eventoId, dto, usuario),
    );
    expect(erro).toBeInstanceOf(BusinessException);
    expect((erro as BusinessException).code).toBe(ERROR_CODES.TV_RATE_LIMITED);
    expect((erro as BusinessException).getStatus()).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
  });
});

async function capturarErro(acao: () => Promise<unknown>): Promise<unknown> {
  try {
    await acao();
    throw new Error('Esperava uma exceção');
  } catch (erro) {
    return erro;
  }
}

import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { OPERATION_KEY } from '../permissions/operation.decorator';
import { RegistrarAcessoNegadoUseCase } from '../../auditoria/application/use-cases/registrar-acesso-negado.use-case';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;
  let obterRolesEfetivas: jest.Mock;
  let registrarAcessoNegado: jest.Mock;

  beforeEach(() => {
    reflector = new Reflector();
    obterRolesEfetivas = jest.fn();
    registrarAcessoNegado = jest.fn().mockResolvedValue(undefined);
    guard = new RolesGuard(
      reflector,
      { obterRolesEfetivas },
      {
        executar: registrarAcessoNegado,
      } as unknown as RegistrarAcessoNegadoUseCase,
    );
  });

  const createMockContext = (
    handlerMetadata?: string,
    user?: { id: number; email: string; nome: string } | null,
  ): ExecutionContext => {
    const handler = () => {};
    if (handlerMetadata) {
      Reflect.defineMetadata(OPERATION_KEY, handlerMetadata, handler);
    }

    return {
      getHandler: () => handler,
      getClass: () => class {},
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    } as unknown as ExecutionContext;
  };

  it('should deny with 403 FORBIDDEN when the handler has no @Operation (deny-by-default)', async () => {
    const context = createMockContext(undefined, {
      id: 7,
      email: 'a@a.com',
      nome: 'User',
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('should allow when the user has the required role', async () => {
    const context = createMockContext('users:read', {
      id: 7,
      email: 'a@a.com',
      nome: 'User',
    });
    obterRolesEfetivas.mockResolvedValue(
      new Set(['users:read', 'categorias:read']),
    );

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
    expect(obterRolesEfetivas.mock.calls).toEqual([[7]]);
  });

  it('should log and throw 403 FORBIDDEN when the user lacks the role', async () => {
    const context = createMockContext('users:delete', {
      id: 7,
      email: 'a@a.com',
      nome: 'User',
    });
    obterRolesEfetivas.mockResolvedValue(new Set(['users:read']));

    await expect(guard.canActivate(context)).rejects.toThrow(
      'Você não tem permissão para acessar esta funcionalidade',
    );
    expect(registrarAcessoNegado).toHaveBeenCalledWith(
      expect.objectContaining({
        usuarioId: 7,
        funcionalidadeTentada: 'users:delete',
        origem: 'API',
      }),
    );
  });

  it('should throw 401 UNAUTHORIZED when there is no user', async () => {
    const context = createMockContext('users:read', null);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should not throw when handler has no metadata (regression for the old join bug)', async () => {
    const context = createMockContext(undefined, {
      id: 7,
      email: 'a@a.com',
      nome: 'User',
    });

    // Should throw ForbiddenException cleanly rather than TypeError (join on undefined)
    try {
      await guard.canActivate(context);
      fail('Should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ForbiddenException);
    }
  });
});

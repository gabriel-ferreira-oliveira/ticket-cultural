import {
  Inject,
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { OPERATION_KEY } from '../permissions/operation.decorator';
import {
  PERMISSOES_USUARIO_PORT,
  type PermissoesUsuarioPort,
} from '../application/ports/permissoes-usuario.port';
import { AuthenticatedUser } from '../../common/crud/crud.types';
import { RegistrarAcessoNegadoUseCase } from '../../auditoria/application/use-cases/registrar-acesso-negado.use-case';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(PERMISSOES_USUARIO_PORT)
    private readonly permissoes: PermissoesUsuarioPort,
    @Optional()
    private readonly registrarAcessoNegado?: RegistrarAcessoNegadoUseCase,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRole = this.reflector.get<string | undefined>(
      OPERATION_KEY,
      context.getHandler(),
    );

    if (!requiredRole) {
      throw new ForbiddenException('Acesso negado');
    }

    const request = context.switchToHttp().getRequest<{
      user?: AuthenticatedUser;
      route?: { path?: string };
    }>();
    const user = request.user;

    if (!user || !Number.isSafeInteger(user.id) || user.id <= 0) {
      throw new UnauthorizedException('Usuário não autenticado');
    }

    const effectiveRoles = await this.permissoes.obterRolesEfetivas(user.id);

    if (!effectiveRoles.has(requiredRole)) {
      try {
        await this.registrarAcessoNegado?.executar({
          usuarioId: user.id,
          dataHora: new Date(),
          funcionalidadeTentada: requiredRole,
          origem: request.route?.path ?? 'API',
        });
      } catch {
        // Qualquer falha de logging mantém a decisão de negar acesso.
      }
      throw new ForbiddenException(
        'Você não tem permissão para acessar esta funcionalidade',
      );
    }

    return true;
  }
}

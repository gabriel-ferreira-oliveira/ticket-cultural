import {
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { BusinessException } from '../../common/exceptions/business.exception';
import type { AuthenticatedUser } from '../../common/crud/crud.types';
import { PERMITIR_SENHA_PENDENTE_KEY } from '../permissions/permitir-senha-pendente.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const autenticado = await super.canActivate(context);
    if (!autenticado) {
      return false;
    }

    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const usuario = request.user;
    const permitirSenhaPendente = this.reflector.getAllAndOverride<boolean>(
      PERMITIR_SENHA_PENDENTE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (usuario?.exigeAlteracaoSenha && !permitirSenhaPendente) {
      throw new BusinessException(
        'Troca de senha obrigatória antes de acessar o sistema.',
        'AUTH_PASSWORD_CHANGE_REQUIRED',
        HttpStatus.FORBIDDEN,
      );
    }

    return true;
  }
}

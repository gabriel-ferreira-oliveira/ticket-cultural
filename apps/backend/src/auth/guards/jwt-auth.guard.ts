import {
  ExecutionContext,
  HttpStatus,
  Inject,
  Injectable,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { BusinessException } from '../../common/exceptions/business.exception';
import type { AuthenticatedUser } from '../../common/crud/crud.types';
import {
  LOG_ACESSO_PORT,
  type LogAcessoPort,
} from '../../auditoria/application/ports/log-acesso.port';
import { PERMITIR_SENHA_PENDENTE_KEY } from '../permissions/permitir-senha-pendente.decorator';

interface PayloadToken {
  sub?: number;
  email?: string;
  exp?: number;
}

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private readonly reflector: Reflector,
    @Optional()
    @Inject(LOG_ACESSO_PORT)
    private readonly logAcesso?: LogAcessoPort,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    let autenticado: boolean;

    try {
      autenticado = (await super.canActivate(context)) as boolean;
    } catch (erro) {
      await this.registrarExpiracao(context);
      throw erro;
    }

    if (!autenticado) {
      return false;
    }

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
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

  private async registrarExpiracao(
    context: ExecutionContext,
  ): Promise<void> {
    if (!this.logAcesso) {
      return;
    }

    const request = context.switchToHttp().getRequest<{
      headers?: { authorization?: string };
    }>();
    const authorization = request.headers?.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      return;
    }

    const token = authorization.slice('Bearer '.length);
    const payload = this.decodificarPayload(token);
    if (!payload?.exp || payload.exp * 1000 > Date.now()) {
      return;
    }

    try {
      await this.logAcesso.registrarEvento({
        usuarioId: payload.sub ?? null,
        email: payload.email ?? '',
        evento: 'SESSAO_EXPIRADA',
      });
    } catch {
      // A falha de auditoria não deve alterar a resposta 401.
    }
  }

  private decodificarPayload(token: string): PayloadToken | null {
    try {
      const parte = token.split('.')[1];
      if (!parte) return null;
      return JSON.parse(
        Buffer.from(parte, 'base64url').toString('utf8'),
      ) as PayloadToken;
    } catch {
      return null;
    }
  }
}

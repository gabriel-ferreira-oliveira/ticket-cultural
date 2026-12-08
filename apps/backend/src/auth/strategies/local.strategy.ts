import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { ApiErrorDetail } from '@repo/utils';
import { ValidarCredenciais } from '../application/use-cases/validar-credenciais.use-case';
import { UsuarioAutenticado } from '../domain/usuario-autenticavel';
import { mapearErroDeAutenticacao } from '../infrastructure/mappers/auth-error.mapper';
import { ValidationException } from '../../common/exceptions/validation.exception';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly validarCredenciais: ValidarCredenciais) {
    super({
      usernameField: 'email',
      passwordField: 'senha',
      passReqToCallback: true,
    });
  }

  async validate(
    req: Request,
    email: unknown,
    senha: unknown,
  ): Promise<UsuarioAutenticado> {
    if (typeof email !== 'string' || typeof senha !== 'string') {
      const details: ApiErrorDetail[] = [];
      if (typeof email !== 'string') {
        details.push({
          field: 'email',
          message: 'O e-mail deve ser uma string válida',
        });
      }
      if (typeof senha !== 'string') {
        details.push({
          field: 'senha',
          message: 'A senha deve ser uma string válida',
        });
      }
      throw new ValidationException(details, 'Dados inválidos');
    }

    let user: UsuarioAutenticado;
    try {
      user = await this.validarCredenciais.executar(email, senha, {
        origem: req.ip ?? req.socket?.remoteAddress ?? null,
        userAgent: req.headers['user-agent'] ?? null,
      });
    } catch (erro) {
      throw mapearErroDeAutenticacao(erro);
    }
    if (!user) {
      throw new UnauthorizedException();
    }
    return user;
  }
}

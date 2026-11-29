import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ApiErrorDetail } from '@repo/utils';
import { AuthService } from '../auth.service';
import { UsuarioAutenticado } from '../domain/usuario-autenticavel';
import { ValidationException } from '../../common/exceptions/validation.exception';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({ usernameField: 'email', passwordField: 'senha' });
  }

  async validate(email: unknown, senha: unknown): Promise<UsuarioAutenticado> {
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

    const user = await this.authService.validateUser(email, senha);
    if (!user) {
      throw new UnauthorizedException();
    }
    return user;
  }
}

import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticatedUser } from '../../common/crud/crud.types';

export interface JwtPayload {
  sub: number;
  email: string;
  nome: string;
  exigeAlteracaoSenha: boolean;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    if (!Number.isSafeInteger(payload.sub) || payload.sub <= 0) {
      throw new UnauthorizedException('ID numérico do usuário inválido');
    }
    return {
      id: payload.sub,
      email: payload.email,
      nome: payload.nome,
      exigeAlteracaoSenha: payload.exigeAlteracaoSenha === true,
    };
  }
}

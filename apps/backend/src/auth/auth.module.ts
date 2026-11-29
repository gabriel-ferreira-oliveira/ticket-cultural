import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { LocalStrategy } from './strategies/local.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';
import { MailerModule } from '../mailer/mailer.module';
import { RecoveryService } from './recovery.service';
import { ValidarCredenciais } from './application/use-cases/validar-credenciais.use-case';
import { GerarToken } from './application/use-cases/gerar-token.use-case';
import {
  COMPARADOR_SENHA_PORT,
  ComparadorSenhaPort,
} from './application/ports/comparador-senha.port';
import {
  GERADOR_TOKEN_PORT,
  GeradorTokenPort,
} from './application/ports/gerador-token.port';
import {
  USUARIO_CREDENCIAIS_PORT,
  UsuarioCredenciaisPort,
} from './application/ports/usuario-credenciais.port';
import { TypeOrmUsuarioCredenciaisAdapter } from './infrastructure/adapters/typeorm-usuario-credenciais.adapter';
import { BcryptComparadorSenhaAdapter } from './infrastructure/adapters/bcrypt-comparador-senha.adapter';
import { JwtGeradorTokenAdapter } from './infrastructure/adapters/jwt-gerador-token.adapter';

@Module({
  imports: [
    forwardRef(() => UsersModule),
    PassportModule,
    MailerModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '60m' },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    LocalStrategy,
    JwtStrategy,
    RecoveryService,
    {
      provide: USUARIO_CREDENCIAIS_PORT,
      useClass: TypeOrmUsuarioCredenciaisAdapter,
    },
    {
      provide: COMPARADOR_SENHA_PORT,
      useClass: BcryptComparadorSenhaAdapter,
    },
    {
      provide: GERADOR_TOKEN_PORT,
      useClass: JwtGeradorTokenAdapter,
    },
    {
      provide: ValidarCredenciais,
      useFactory: (
        usuarios: UsuarioCredenciaisPort,
        comparadorSenha: ComparadorSenhaPort,
      ) => new ValidarCredenciais(usuarios, comparadorSenha),
      inject: [USUARIO_CREDENCIAIS_PORT, COMPARADOR_SENHA_PORT],
    },
    {
      provide: GerarToken,
      useFactory: (geradorToken: GeradorTokenPort) =>
        new GerarToken(geradorToken),
      inject: [GERADOR_TOKEN_PORT],
    },
  ],
  exports: [AuthService, RecoveryService],
})
export class AuthModule {}

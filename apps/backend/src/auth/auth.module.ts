import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { LocalStrategy } from './strategies/local.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';
import { MailerModule } from '../mailer/mailer.module';
import { ConsultarRolesUsuario } from './application/use-cases/consultar-roles-usuario.use-case';
import { ValidarCredenciais } from './application/use-cases/validar-credenciais.use-case';
import { GerarToken } from './application/use-cases/gerar-token.use-case';
import { SolicitarRecuperacaoSenha } from './application/use-cases/solicitar-recuperacao-senha.use-case';
import { RedefinirSenha } from './application/use-cases/redefinir-senha.use-case';
import { ValidarCodigoRecuperacao } from './application/use-cases/validar-codigo-recuperacao.use-case';
import { VerificarCodigoRecuperacao } from './application/use-cases/verificar-codigo-recuperacao.use-case';
import {
  LOG_ACESSO_PORT,
  type LogAcessoPort,
} from '../auditoria/application/ports/log-acesso.port';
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
import {
  USUARIO_RECUPERACAO_PORT,
  UsuarioRecuperacaoPort,
} from './application/ports/usuario-recuperacao.port';
import {
  RECUPERACAO_SENHA_PORT,
  RecuperacaoSenhaPort,
} from './application/ports/recuperacao-senha.port';
import {
  EMAIL_RECUPERACAO_PORT,
  EmailRecuperacaoPort,
} from './application/ports/email-recuperacao.port';
import {
  GERADOR_HASH_SENHA_PORT,
  GeradorHashSenhaPort,
} from './application/ports/gerador-hash-senha.port';
import {
  PERMISSOES_USUARIO_PORT,
  PermissoesUsuarioPort,
} from './application/ports/permissoes-usuario.port';
import { TypeOrmUsuarioCredenciaisAdapter } from './infrastructure/adapters/typeorm-usuario-credenciais.adapter';
import { BcryptComparadorSenhaAdapter } from './infrastructure/adapters/bcrypt-comparador-senha.adapter';
import { JwtGeradorTokenAdapter } from './infrastructure/adapters/jwt-gerador-token.adapter';
import { TypeOrmUsuarioRecuperacaoAdapter } from './infrastructure/adapters/typeorm-usuario-recuperacao.adapter';
import { TypeOrmRecuperacaoSenhaAdapter } from './infrastructure/adapters/typeorm-recuperacao-senha.adapter';
import { RecuperacaoSenha } from './infrastructure/entities/recuperacao-senha.entity';
import { MailerEmailRecuperacaoAdapter } from './infrastructure/adapters/mailer-email-recuperacao.adapter';
import { BcryptGeradorHashSenhaAdapter } from './infrastructure/adapters/bcrypt-gerador-hash-senha.adapter';
import { TrocarSenhaPrimeiroAcesso } from './application/use-cases/trocar-senha-primeiro-acesso.use-case';
import {
  TROCA_SENHA_PRIMEIRO_ACESSO_PORT,
  TrocaSenhaPrimeiroAcessoPort,
} from './application/ports/troca-senha-primeiro-acesso.port';
import { TrocaSenhaPrimeiroAcessoAdapter } from './infrastructure/adapters/troca-senha-primeiro-acesso.adapter';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { UsuarioOrmEntity } from '../users/infrastructure/persistence/entities/usuario.orm-entity';

@Module({
  imports: [
    forwardRef(() => UsersModule),
    TypeOrmModule.forFeature([UsuarioOrmEntity, RecuperacaoSenha]),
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
    LocalStrategy,
    JwtStrategy,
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
      provide: USUARIO_RECUPERACAO_PORT,
      useClass: TypeOrmUsuarioRecuperacaoAdapter,
    },
    {
      provide: RECUPERACAO_SENHA_PORT,
      useClass: TypeOrmRecuperacaoSenhaAdapter,
    },
    {
      provide: EMAIL_RECUPERACAO_PORT,
      useClass: MailerEmailRecuperacaoAdapter,
    },
    {
      provide: GERADOR_HASH_SENHA_PORT,
      useClass: BcryptGeradorHashSenhaAdapter,
    },
    {
      provide: ValidarCredenciais,
      useFactory: (
        usuarios: UsuarioCredenciaisPort,
        comparadorSenha: ComparadorSenhaPort,
        logAcesso: LogAcessoPort,
      ) => new ValidarCredenciais(usuarios, comparadorSenha, logAcesso),
      inject: [
        USUARIO_CREDENCIAIS_PORT,
        COMPARADOR_SENHA_PORT,
        LOG_ACESSO_PORT,
      ],
    },
    {
      provide: GerarToken,
      useFactory: (geradorToken: GeradorTokenPort) =>
        new GerarToken(geradorToken),
      inject: [GERADOR_TOKEN_PORT],
    },
    {
      provide: ConsultarRolesUsuario,
      useFactory: (permissoes: PermissoesUsuarioPort) =>
        new ConsultarRolesUsuario(permissoes),
      inject: [PERMISSOES_USUARIO_PORT],
    },
    {
      provide: SolicitarRecuperacaoSenha,
      useFactory: (
        usuarios: UsuarioRecuperacaoPort,
        recuperacao: RecuperacaoSenhaPort,
        email: EmailRecuperacaoPort,
        geradorHash: GeradorHashSenhaPort,
      ) =>
        new SolicitarRecuperacaoSenha(
          usuarios,
          recuperacao,
          email,
          geradorHash,
        ),
      inject: [
        USUARIO_RECUPERACAO_PORT,
        RECUPERACAO_SENHA_PORT,
        EMAIL_RECUPERACAO_PORT,
        GERADOR_HASH_SENHA_PORT,
      ],
    },
    {
      provide: ValidarCodigoRecuperacao,
      useFactory: (
        usuarios: UsuarioRecuperacaoPort,
        recuperacao: RecuperacaoSenhaPort,
        geradorHash: GeradorHashSenhaPort,
      ) => new ValidarCodigoRecuperacao(usuarios, recuperacao, geradorHash),
      inject: [
        USUARIO_RECUPERACAO_PORT,
        RECUPERACAO_SENHA_PORT,
        GERADOR_HASH_SENHA_PORT,
      ],
    },
    {
      provide: VerificarCodigoRecuperacao,
      useFactory: (validarCodigo: ValidarCodigoRecuperacao) =>
        new VerificarCodigoRecuperacao(validarCodigo),
      inject: [ValidarCodigoRecuperacao],
    },
    {
      provide: RedefinirSenha,
      useFactory: (
        recuperacao: RecuperacaoSenhaPort,
        usuarios: UsuarioRecuperacaoPort,
        validarCodigo: ValidarCodigoRecuperacao,
        geradorHash: GeradorHashSenhaPort,
      ) =>
        new RedefinirSenha(
          recuperacao,
          usuarios,
          validarCodigo,
          geradorHash,
        ),
      inject: [
        RECUPERACAO_SENHA_PORT,
        USUARIO_RECUPERACAO_PORT,
        ValidarCodigoRecuperacao,
        GERADOR_HASH_SENHA_PORT,
      ],
    },
    {
      provide: TROCA_SENHA_PRIMEIRO_ACESSO_PORT,
      useClass: TrocaSenhaPrimeiroAcessoAdapter,
    },
    {
      provide: TrocarSenhaPrimeiroAcesso,
      useFactory: (
        usuarios: TrocaSenhaPrimeiroAcessoPort,
        geradorHash: GeradorHashSenhaPort,
      ) => new TrocarSenhaPrimeiroAcesso(usuarios, geradorHash),
      inject: [TROCA_SENHA_PRIMEIRO_ACESSO_PORT, GERADOR_HASH_SENHA_PORT],
    },
  ],
  exports: [],
})
export class AuthModule {}

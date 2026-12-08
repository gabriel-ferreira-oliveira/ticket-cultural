import { Test, TestingModule } from '@nestjs/testing';
import { HttpStatus, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { ConsultarRolesUsuario } from './application/use-cases/consultar-roles-usuario.use-case';
import { GerarToken } from './application/use-cases/gerar-token.use-case';
import { RedefinirSenha } from './application/use-cases/redefinir-senha.use-case';
import { SolicitarRecuperacaoSenha } from './application/use-cases/solicitar-recuperacao-senha.use-case';
import { ValidarCredenciais } from './application/use-cases/validar-credenciais.use-case';
import { TokenRecuperacaoInvalidoError } from './domain/errors/token-recuperacao-invalido.error';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { AppValidationPipe } from '../common/pipes/app-validation.pipe';
import { BusinessException } from '../common/exceptions/business.exception';
import { TrocarSenhaPrimeiroAcesso } from './application/use-cases/trocar-senha-primeiro-acesso.use-case';
import { LOG_ACESSO_PORT } from '../auditoria/application/ports/log-acesso.port';

describe('AuthController (integration)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let gerarTokenMock: { executar: jest.Mock };
  let consultarRolesUsuarioMock: { executar: jest.Mock };
  let solicitarRecuperacaoSenhaMock: { executar: jest.Mock };
  let redefinirSenhaMock: { executar: jest.Mock };
  let validarCredenciaisMock: { executar: jest.Mock };
  let trocarSenhaPrimeiroAcessoMock: { executar: jest.Mock };
  let logAcessoMock: {
    registrarEvento: jest.Mock;
    registrarAcessoNegado: jest.Mock;
  };

  const JWT_SECRET = 'test_jwt_secret_12345';

  beforeEach(async () => {
    gerarTokenMock = {
      executar: jest.fn().mockResolvedValue({ access_token: 'token_xyz' }),
    };
    consultarRolesUsuarioMock = {
      executar: jest.fn().mockResolvedValue({
        roles: ['perfis:read', 'users:read'],
      }),
    };
    solicitarRecuperacaoSenhaMock = {
      executar: jest.fn().mockResolvedValue({
        message: 'Se o e-mail existir, um link de recuperação será enviado.',
      }),
    };
    redefinirSenhaMock = {
      executar: jest.fn().mockResolvedValue({
        message: 'Senha redefinida com sucesso.',
      }),
    };
    validarCredenciaisMock = {
      executar: jest.fn(),
    };
    trocarSenhaPrimeiroAcessoMock = {
      executar: jest.fn().mockResolvedValue({
        message: 'Senha atualizada com sucesso.',
      }),
    };
    logAcessoMock = {
      registrarEvento: jest.fn().mockResolvedValue(undefined),
      registrarAcessoNegado: jest.fn().mockResolvedValue(undefined),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        PassportModule.register({ defaultStrategy: 'jwt' }),
        JwtModule.register({
          secret: JWT_SECRET,
          signOptions: { expiresIn: '60m' },
        }),
      ],
      controllers: [AuthController],
      providers: [
        { provide: GerarToken, useValue: gerarTokenMock },
        {
          provide: ConsultarRolesUsuario,
          useValue: consultarRolesUsuarioMock,
        },
        {
          provide: SolicitarRecuperacaoSenha,
          useValue: solicitarRecuperacaoSenhaMock,
        },
        { provide: RedefinirSenha, useValue: redefinirSenhaMock },
        { provide: ValidarCredenciais, useValue: validarCredenciaisMock },
        {
          provide: TrocarSenhaPrimeiroAcesso,
          useValue: trocarSenhaPrimeiroAcessoMock,
        },
        { provide: LOG_ACESSO_PORT, useValue: logAcessoMock },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: (key: string) => {
              if (key === 'JWT_SECRET') return JWT_SECRET;
              throw new Error(`Missing config ${key}`);
            },
          },
        },
        JwtStrategy,
        LocalStrategy,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new AppValidationPipe());
    await app.init();

    jwtService = moduleFixture.get<JwtService>(JwtService);
  });

  afterEach(async () => {
    await app.close();
  });

  it('does not expose public self-registration', async () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    await request(server)
      .post('/auth/register')
      .send({ email: 'novo@ueg.br', nome: 'Novo', senha: 'SenhaForte123!' })
      .expect(404);
  });

  it('login should reject non-string credentials with 400 VALIDATION_ERROR', async () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/login')
      .send({ email: 123, senha: 123 })
      .expect(400);

    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        error: 'VALIDATION_ERROR',
      }),
    );
    expect(validarCredenciaisMock.executar).not.toHaveBeenCalled();
  });

  it('login should generate the token for the authenticated user', async () => {
    const usuario = {
      id: 42,
      email: 'user@ueg.br',
      nome: 'Usuario',
      ativo: true,
      exigeAlteracaoSenha: true,
    };
    validarCredenciaisMock.executar.mockResolvedValue(usuario);

    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/login')
      .send({ email: 'user@ueg.br', senha: 'password123' })
      .expect(201);

    expect(validarCredenciaisMock.executar).toHaveBeenCalledWith(
      'user@ueg.br',
      'password123',
      expect.objectContaining({
        origem: expect.any(String),
        userAgent: null,
      }),
    );
    expect(gerarTokenMock.executar).toHaveBeenCalledWith(usuario);
    expect(res.body).toEqual({
      access_token: 'token_xyz',
      exigeAlteracaoSenha: true,
    });
  });

  it('forgot-password should reject a missing email with 400 VALIDATION_ERROR', async () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/forgot-password')
      .send({})
      .expect(400);

    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        error: 'VALIDATION_ERROR',
      }),
    );
    expect(solicitarRecuperacaoSenhaMock.executar).not.toHaveBeenCalled();
  });

  it('forgot-password should delegate and return the generic message', async () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/forgot-password')
      .send({ email: 'novo@ueg.br' })
      .expect(201);

    expect(res.body).toEqual({
      message: 'Se o e-mail existir, um link de recuperação será enviado.',
    });
    expect(solicitarRecuperacaoSenhaMock.executar).toHaveBeenCalledWith(
      'novo@ueg.br',
    );
  });

  it('forgot-password should keep the generic 201 response when the mailer fails', async () => {
    solicitarRecuperacaoSenhaMock.executar.mockRejectedValue(
      new BusinessException(
        'Não foi possível enviar o e-mail de recuperação',
        'EMAIL_SEND_FAILED',
        HttpStatus.SERVICE_UNAVAILABLE,
      ),
    );

    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/forgot-password')
      .send({ email: 'novo@ueg.br' })
      .expect(201);

    expect(res.body).toEqual({
      message: 'Se o e-mail existir, um link de recuperação será enviado.',
    });
    expect(solicitarRecuperacaoSenhaMock.executar).toHaveBeenCalledWith(
      'novo@ueg.br',
    );
  });

  it('forgot-password should propagate unexpected errors', async () => {
    solicitarRecuperacaoSenhaMock.executar.mockRejectedValue(
      new BusinessException(
        'Falha inesperada',
        'UNEXPECTED_ERROR',
        HttpStatus.INTERNAL_SERVER_ERROR,
      ),
    );

    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/forgot-password')
      .send({ email: 'novo@ueg.br' })
      .expect(500);

    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 500,
        error: 'UNEXPECTED_ERROR',
      }),
    );
  });

  it('reset-password should reject a missing new password with 400 VALIDATION_ERROR', async () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/reset-password')
      .send({ token: 'token-123' })
      .expect(400);

    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        error: 'VALIDATION_ERROR',
      }),
    );
    expect(redefinirSenhaMock.executar).not.toHaveBeenCalled();
  });

  it('reset-password should map an invalid token to 400 AUTH_INVALID_TOKEN', async () => {
    redefinirSenhaMock.executar.mockRejectedValue(
      new TokenRecuperacaoInvalidoError(),
    );

    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/reset-password')
      .send({
        token: 'token-invalido',
        newPassword: 'NovaSenha@123',
        confirmarNovaSenha: 'NovaSenha@123',
      })
      .expect(400);

    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        error: 'AUTH_INVALID_TOKEN',
      }),
    );
    expect(redefinirSenhaMock.executar).toHaveBeenCalledWith(
      'token-invalido',
      'NovaSenha@123',
      'NovaSenha@123',
    );
  });

  it('reset-password should delegate and return the success message', async () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/reset-password')
      .send({
        token: 'token-123',
        newPassword: 'NovaSenha@123',
        confirmarNovaSenha: 'NovaSenha@123',
      })
      .expect(201);

    expect(res.body).toEqual({ message: 'Senha redefinida com sucesso.' });
    expect(redefinirSenhaMock.executar).toHaveBeenCalledWith(
      'token-123',
      'NovaSenha@123',
      'NovaSenha@123',
    );
  });

  it('GET /auth/me/roles should return 401 without token', async () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    await request(server).get('/auth/me/roles').expect(401);
  });

  it('GET /auth/me/roles should return 403 while first access is pending', async () => {
    const token = jwtService.sign({
      sub: 222,
      email: 'user@ueg.br',
      nome: 'Usuario Token',
      exigeAlteracaoSenha: true,
    });

    const server = app.getHttpServer() as Parameters<typeof request>[0];
    await request(server)
      .get('/auth/me/roles')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('GET /auth/me/roles should delegate to ConsultarRolesUsuario', async () => {
    const token = jwtService.sign({
      sub: 222,
      email: 'user@ueg.br',
      nome: 'Usuario Token',
    });

    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .get('/auth/me/roles')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(consultarRolesUsuarioMock.executar).toHaveBeenCalledWith(222);
    expect(res.body).toEqual({
      roles: ['perfis:read', 'users:read'],
    });
  });

  it('registra o logout e retorna 204', async () => {
    const token = jwtService.sign({
      sub: 77,
      email: 'user@ueg.br',
      nome: 'Usuario',
      exigeAlteracaoSenha: false,
    });

    const server = app.getHttpServer() as Parameters<typeof request>[0];
    await request(server)
      .post('/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(204);

    expect(logAcessoMock.registrarEvento).toHaveBeenCalledWith(
      expect.objectContaining({
        usuarioId: 77,
        email: 'user@ueg.br',
        evento: 'LOGOUT',
      }),
    );
  });

  it('troca a senha usando o usuário do JWT, não um ID do corpo', async () => {
    const userId = 22222222;
    const token = jwtService.sign({
      sub: userId,
      email: 'user@ueg.br',
      nome: 'Usuario',
      exigeAlteracaoSenha: true,
    });

    const server = app.getHttpServer() as Parameters<typeof request>[0];

    await request(server)
      .post('/auth/change-password-first-access')
      .set('Authorization', `Bearer ${token}`)
      .send({
        novaSenha: 'NovaSenha@123',
        confirmarNovaSenha: 'NovaSenha@123',
      })
      .expect(200);

    expect(trocarSenhaPrimeiroAcessoMock.executar).toHaveBeenCalledWith(
      userId,
      'NovaSenha@123',
      'NovaSenha@123',
    );
  });
});

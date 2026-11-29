import { Test, TestingModule } from '@nestjs/testing';
import { HttpStatus, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { PermissionsService } from './permissions/permissions.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { ConfigService } from '@nestjs/config';
import { AppValidationPipe } from '../common/pipes/app-validation.pipe';
import { BusinessException } from '../common/exceptions/business.exception';

describe('AuthController (integration)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let permissionsServiceMock: {
    getEffectiveRoles: jest.Mock;
  };
  let usersServiceMock: {
    registerSelf: jest.Mock;
  };
  let authServiceMock: {
    login: jest.Mock;
    validateUser: jest.Mock;
    solicitarRecuperacao: jest.Mock;
    redefinirSenha: jest.Mock;
  };

  const JWT_SECRET = 'test_jwt_secret_12345';

  beforeEach(async () => {
    permissionsServiceMock = {
      getEffectiveRoles: jest
        .fn()
        .mockResolvedValue(
          new Set(['users:read', 'categorias:read', 'perfis:read']),
        ),
    };

    usersServiceMock = {
      registerSelf: jest.fn().mockResolvedValue({
        id: '22222222-2222-2222-2222-222222222222',
        email: 'novo@ueg.br',
        nome: 'Novo Usuario',
        ativo: false,
      }),
    };

    authServiceMock = {
      login: jest.fn(),
      validateUser: jest.fn(),
      solicitarRecuperacao: jest.fn().mockResolvedValue({
        message: 'Se o e-mail existir, um link de recuperação será enviado.',
      }),
      redefinirSenha: jest.fn().mockResolvedValue({
        message: 'Senha redefinida com sucesso.',
      }),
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
        { provide: AuthService, useValue: authServiceMock },
        { provide: UsersService, useValue: usersServiceMock },
        { provide: PermissionsService, useValue: permissionsServiceMock },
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

  it('register should delegate to registerSelf', async () => {
    const payload = {
      email: 'novo@ueg.br',
      nome: 'Novo Usuario',
      senha: 'password123',
    };

    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/register')
      .send(payload)
      .expect(201);

    expect(usersServiceMock.registerSelf).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'novo@ueg.br',
        nome: 'Novo Usuario',
        senha: 'password123',
      }),
    );
    expect(res.body).toEqual({
      id: '22222222-2222-2222-2222-222222222222',
      email: 'novo@ueg.br',
      nome: 'Novo Usuario',
      ativo: false,
    });
  });

  it('register should reject an empty body with 400 VALIDATION_ERROR', async () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/register')
      .send({})
      .expect(400);

    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        error: 'VALIDATION_ERROR',
      }),
    );
    expect(usersServiceMock.registerSelf).not.toHaveBeenCalled();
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
    expect(authServiceMock.validateUser).not.toHaveBeenCalled();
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
    expect(authServiceMock.solicitarRecuperacao).not.toHaveBeenCalled();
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
    expect(authServiceMock.solicitarRecuperacao).toHaveBeenCalledWith(
      'novo@ueg.br',
    );
  });

  it('forgot-password should keep the generic 201 response when the mailer fails', async () => {
    authServiceMock.solicitarRecuperacao.mockRejectedValue(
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
    expect(authServiceMock.solicitarRecuperacao).toHaveBeenCalledWith(
      'novo@ueg.br',
    );
  });

  it('forgot-password should propagate unexpected errors', async () => {
    authServiceMock.solicitarRecuperacao.mockRejectedValue(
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
    expect(authServiceMock.redefinirSenha).not.toHaveBeenCalled();
  });

  it('reset-password should return 400 AUTH_INVALID_TOKEN for an invalid token', async () => {
    authServiceMock.redefinirSenha.mockRejectedValue(
      new BusinessException('Token inválido ou expirado', 'AUTH_INVALID_TOKEN'),
    );

    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/reset-password')
      .send({ token: 'token-invalido', newPassword: '123456' })
      .expect(400);

    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        error: 'AUTH_INVALID_TOKEN',
      }),
    );
    expect(authServiceMock.redefinirSenha).toHaveBeenCalledWith(
      'token-invalido',
      '123456',
    );
  });

  it('reset-password should delegate and return the success message', async () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .post('/auth/reset-password')
      .send({ token: 'token-123', newPassword: '123456' })
      .expect(201);

    expect(res.body).toEqual({ message: 'Senha redefinida com sucesso.' });
    expect(authServiceMock.redefinirSenha).toHaveBeenCalledWith(
      'token-123',
      '123456',
    );
  });

  it('GET /auth/me/roles should return 401 without token', async () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    await request(server).get('/auth/me/roles').expect(401);
  });

  it('GET /auth/me/roles should return sorted effective roles of the token user', async () => {
    const token = jwtService.sign({
      sub: '22222222-2222-2222-2222-222222222222',
      email: 'user@ueg.br',
      nome: 'Usuario Token',
    });

    const server = app.getHttpServer() as Parameters<typeof request>[0];
    const res = await request(server)
      .get('/auth/me/roles')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(permissionsServiceMock.getEffectiveRoles).toHaveBeenCalledWith(
      '22222222-2222-2222-2222-222222222222',
    );
    expect(res.body).toEqual({
      roles: ['categorias:read', 'perfis:read', 'users:read'],
    });
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { HttpStatus, INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { CadastrarUsuario } from './application/use-cases/cadastrar-usuario.use-case';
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

describe('AuthController (integration)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let gerarTokenMock: { executar: jest.Mock };
  let cadastrarUsuarioMock: { executar: jest.Mock };
  let consultarRolesUsuarioMock: { executar: jest.Mock };
  let solicitarRecuperacaoSenhaMock: { executar: jest.Mock };
  let redefinirSenhaMock: { executar: jest.Mock };
  let validarCredenciaisMock: { executar: jest.Mock };

  const JWT_SECRET = 'test_jwt_secret_12345';

  beforeEach(async () => {
    gerarTokenMock = {
      executar: jest.fn().mockResolvedValue({ access_token: 'token_xyz' }),
    };
    cadastrarUsuarioMock = {
      executar: jest.fn().mockResolvedValue({
        id: '22222222-2222-2222-2222-222222222222',
        email: 'novo@ueg.br',
        nome: 'Novo Usuario',
        ativo: false,
      }),
    };
    consultarRolesUsuarioMock = {
      executar: jest.fn().mockResolvedValue({
        roles: ['categorias:read', 'perfis:read', 'users:read'],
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
        { provide: CadastrarUsuario, useValue: cadastrarUsuarioMock },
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

  it('register should delegate to CadastrarUsuario', async () => {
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

    expect(cadastrarUsuarioMock.executar).toHaveBeenCalledWith(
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
    expect(cadastrarUsuarioMock.executar).not.toHaveBeenCalled();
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
      id: '22222222-2222-2222-2222-222222222222',
      email: 'user@ueg.br',
      nome: 'Usuario',
      ativo: true,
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
    );
    expect(gerarTokenMock.executar).toHaveBeenCalledWith(usuario);
    expect(res.body).toEqual({ access_token: 'token_xyz' });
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
      .send({ token: 'token-invalido', newPassword: '123456' })
      .expect(400);

    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        error: 'AUTH_INVALID_TOKEN',
      }),
    );
    expect(redefinirSenhaMock.executar).toHaveBeenCalledWith(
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
    expect(redefinirSenhaMock.executar).toHaveBeenCalledWith(
      'token-123',
      '123456',
    );
  });

  it('GET /auth/me/roles should return 401 without token', async () => {
    const server = app.getHttpServer() as Parameters<typeof request>[0];
    await request(server).get('/auth/me/roles').expect(401);
  });

  it('GET /auth/me/roles should delegate to ConsultarRolesUsuario', async () => {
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

    expect(consultarRolesUsuarioMock.executar).toHaveBeenCalledWith(
      '22222222-2222-2222-2222-222222222222',
    );
    expect(res.body).toEqual({
      roles: ['categorias:read', 'perfis:read', 'users:read'],
    });
  });
});

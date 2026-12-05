import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { existsSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import request from 'supertest';
import { AppModule } from '../app.module';
import { dataSourceOptions } from '../database/data-source';
import { RecoveryService } from './infrastructure/recovery.service';

interface ErrorResponse {
  statusCode: number;
  error: string;
  message: string;
  path: string;
  timestamp: string;
  details?: { field: string; message: string }[];
  stack?: unknown;
}

interface LoginResponse {
  access_token: string;
}

interface RegisterResponse {
  id: string;
  email: string;
  nome: string;
  ativo: boolean;
}

/**
 * Caracterização do contrato HTTP de autenticação. A aplicação é criada a
 * partir do `AppModule`, que concentra a configuração de validação usada
 * também em produção. Nenhum pipe é adicionado manualmente aqui.
 *
 * Os casos que retornavam 500 na Fase 0 passam a exigir 400 na Fase 1.
 */
describe('Auth HTTP characterization (Fase 1)', () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];
  let dbPath: string;

  beforeAll(async () => {
    dbPath = join(tmpdir(), `auth-characterization-${Date.now()}.sqlite`);
    if (existsSync(dbPath)) {
      unlinkSync(dbPath);
    }

    (dataSourceOptions as { database: string }).database = dbPath;
    process.env.DATABASE_NAME = dbPath;
    process.env.JWT_SECRET = 'auth-characterization-secret-12345';
    process.env.ADMIN_EMAIL = 'admin@ueg.br';
    process.env.ADMIN_PASSWORD = 'adminPassword123';
    process.env.EMAIL_DISABLED = 'true';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    server = app.getHttpServer() as Parameters<typeof request>[0];
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (existsSync(dbPath)) {
      try {
        unlinkSync(dbPath);
      } catch {
        // ignore
      }
    }
  }, 30000);

  it('POST /auth/login retorna 201 com access_token no sucesso', async () => {
    const res = await request(server)
      .post('/auth/login')
      .send({ email: 'admin@ueg.br', senha: 'adminPassword123' })
      .expect(201);

    expect((res.body as LoginResponse).access_token).toEqual(
      expect.any(String),
    );
  });

  it('POST /auth/login com credenciais erradas retorna 400 AUTH_INVALID_CREDENTIALS', async () => {
    const res = await request(server)
      .post('/auth/login')
      .send({ email: 'admin@ueg.br', senha: 'senha-errada' })
      .expect(400);

    expect((res.body as ErrorResponse).error).toBe('AUTH_INVALID_CREDENTIALS');
  });

  it('POST /auth/login sem corpo retorna 401 UNAUTHORIZED', async () => {
    const res = await request(server).post('/auth/login').send({}).expect(401);

    expect((res.body as ErrorResponse).error).toBe('UNAUTHORIZED');
  });

  it('POST /auth/login com tipos inválidos retorna 400 VALIDATION_ERROR', async () => {
    const res = await request(server)
      .post('/auth/login')
      .send({ email: 123, senha: 123 })
      .expect(400);

    const body = res.body as ErrorResponse;
    expect(body.error).toBe('VALIDATION_ERROR');
    expect(body.stack).toBeUndefined();
    expect(body.details?.map((detail) => detail.field)).toEqual(
      expect.arrayContaining(['email', 'senha']),
    );
  });

  it('POST /auth/register sem campos retorna 400 VALIDATION_ERROR', async () => {
    const res = await request(server)
      .post('/auth/register')
      .send({})
      .expect(400);

    const body = res.body as ErrorResponse;
    expect(body.error).toBe('VALIDATION_ERROR');
    expect(body.stack).toBeUndefined();
    expect(body.details?.map((detail) => detail.field)).toEqual(
      expect.arrayContaining(['email', 'nome', 'senha']),
    );
  });

  it('POST /auth/register com tipos inválidos retorna 400 VALIDATION_ERROR', async () => {
    const res = await request(server)
      .post('/auth/register')
      .send({ email: 123, nome: 456, senha: 789 })
      .expect(400);

    const body = res.body as ErrorResponse;
    expect(body.error).toBe('VALIDATION_ERROR');
    expect(body.details?.map((detail) => detail.field)).toEqual(
      expect.arrayContaining(['email', 'nome', 'senha']),
    );
  });

  it('POST /auth/register com dados válidos mantém 201 e ativo=false', async () => {
    const email = `fase1-${Date.now()}@ueg.br`;
    const res = await request(server)
      .post('/auth/register')
      .send({ email, nome: 'Usuário Fase 1', senha: 'senha123' })
      .expect(201);

    const body = res.body as RegisterResponse;
    expect(body).toEqual(
      expect.objectContaining({
        email,
        nome: 'Usuário Fase 1',
        ativo: false,
      }),
    );
    expect(body.id).toEqual(expect.any(String));
  });

  it('POST /auth/register com e-mail já cadastrado retorna 400 AUTH_EMAIL_EXISTS', async () => {
    const email = `duplicado-${Date.now()}@ueg.br`;

    await request(server)
      .post('/auth/register')
      .send({ email, nome: 'Usuário Duplicado', senha: 'senha123' })
      .expect(201);

    const res = await request(server)
      .post('/auth/register')
      .send({ email, nome: 'Outro Nome', senha: 'outraSenha123' })
      .expect(400);

    const body = res.body as ErrorResponse;
    expect(body.error).toBe('AUTH_EMAIL_EXISTS');
    expect(body.message).toBe('E-mail já está em uso');
  });

  it('POST /auth/forgot-password sem e-mail retorna 400 VALIDATION_ERROR', async () => {
    const res = await request(server)
      .post('/auth/forgot-password')
      .send({})
      .expect(400);

    const body = res.body as ErrorResponse;
    expect(body.error).toBe('VALIDATION_ERROR');
    expect(body.stack).toBeUndefined();
    expect(body.details?.map((detail) => detail.field)).toContain('email');
  });

  it('POST /auth/forgot-password com e-mail não textual retorna 400 VALIDATION_ERROR', async () => {
    const res = await request(server)
      .post('/auth/forgot-password')
      .send({ email: 123 })
      .expect(400);

    const body = res.body as ErrorResponse;
    expect(body.error).toBe('VALIDATION_ERROR');
    expect(body.details?.map((detail) => detail.field)).toContain('email');
  });

  it('POST /auth/forgot-password com e-mail inexistente mantém resposta genérica 201', async () => {
    const res = await request(server)
      .post('/auth/forgot-password')
      .send({ email: 'nao-existe@ueg.br' })
      .expect(201);

    expect(res.body).toEqual({
      message: 'Se o e-mail existir, um link de recuperação será enviado.',
    });
  });

  it('POST /auth/reset-password com token válido e sem nova senha retorna 400 VALIDATION_ERROR', async () => {
    const recoveryService = app.get(RecoveryService);
    const token = recoveryService.generateToken('admin@ueg.br');

    const res = await request(server)
      .post('/auth/reset-password')
      .send({ token })
      .expect(400);

    const body = res.body as ErrorResponse;
    expect(body.error).toBe('VALIDATION_ERROR');
    expect(body.stack).toBeUndefined();
    expect(body.details?.map((detail) => detail.field)).toContain(
      'newPassword',
    );
  });

  it('POST /auth/reset-password com nova senha curta retorna 400 VALIDATION_ERROR', async () => {
    const recoveryService = app.get(RecoveryService);
    const token = recoveryService.generateToken('admin@ueg.br');

    const res = await request(server)
      .post('/auth/reset-password')
      .send({ token, newPassword: '123' })
      .expect(400);

    const body = res.body as ErrorResponse;
    expect(body.error).toBe('VALIDATION_ERROR');
    expect(body.details?.map((detail) => detail.field)).toContain(
      'newPassword',
    );
  });

  it('POST /auth/reset-password com token inválido retorna 400 AUTH_INVALID_TOKEN', async () => {
    const res = await request(server)
      .post('/auth/reset-password')
      .send({ token: 'token-invalido', newPassword: '123456' })
      .expect(400);

    expect((res.body as ErrorResponse).error).toBe('AUTH_INVALID_TOKEN');
  });

  it('POST /users/:id/reset-password com admin autenticado dispara a recuperação', async () => {
    const login = await request(server)
      .post('/auth/login')
      .send({ email: 'admin@ueg.br', senha: 'adminPassword123' })
      .expect(201);
    const adminToken = (login.body as LoginResponse).access_token;

    const email = `reset-admin-${Date.now()}@ueg.br`;
    const registro = await request(server)
      .post('/auth/register')
      .send({ email, nome: 'Usuário Reset', senha: 'senha123' })
      .expect(201);
    const usuarioId = (registro.body as RegisterResponse).id;

    const res = await request(server)
      .post(`/users/${usuarioId}/reset-password`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);

    expect(res.body).toEqual({
      message: 'E-mail de recuperação de senha enviado com sucesso.',
    });
  });

  it('POST /users/:id/reset-password com usuário inexistente retorna 404 USER_NOT_FOUND', async () => {
    const login = await request(server)
      .post('/auth/login')
      .send({ email: 'admin@ueg.br', senha: 'adminPassword123' })
      .expect(201);
    const adminToken = (login.body as LoginResponse).access_token;

    const res = await request(server)
      .post('/users/33333333-3333-3333-3333-333333333333/reset-password')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);

    expect((res.body as ErrorResponse).error).toBe('USER_NOT_FOUND');
  });

  it('POST /auth/reset-password com token válido redefine a senha e consome o token', async () => {
    const recoveryService = app.get(RecoveryService);
    const token = recoveryService.generateToken('admin@ueg.br');

    const res = await request(server)
      .post('/auth/reset-password')
      .send({ token, newPassword: 'novaSenhaAdmin123' })
      .expect(201);

    expect(res.body).toEqual({ message: 'Senha redefinida com sucesso.' });

    const login = await request(server)
      .post('/auth/login')
      .send({ email: 'admin@ueg.br', senha: 'novaSenhaAdmin123' })
      .expect(201);

    expect((login.body as LoginResponse).access_token).toEqual(
      expect.any(String),
    );

    const reutilizacao = await request(server)
      .post('/auth/reset-password')
      .send({ token, newPassword: 'outraSenha123' })
      .expect(400);

    expect((reutilizacao.body as ErrorResponse).error).toBe(
      'AUTH_INVALID_TOKEN',
    );
  });
});

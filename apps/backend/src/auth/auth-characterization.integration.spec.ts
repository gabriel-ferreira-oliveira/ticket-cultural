import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { existsSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import request from 'supertest';
import { AppModule } from '../app.module';
import { dataSourceOptions } from '../database/data-source';
import { RecoveryService } from './recovery.service';

interface ErrorResponse {
  statusCode: number;
  error: string;
  message: string;
  path: string;
  timestamp: string;
  stack?: unknown;
}

interface LoginResponse {
  access_token: string;
}

/**
 * Caracterização do contrato HTTP de autenticação no estado anterior à
 * refatoração. A aplicação é criada sem `ValidationPipe` global, exatamente
 * como em `main.ts`, para que os defeitos atuais não sejam mascarados.
 *
 * Os casos marcados com "bug atual" devem mudar para 400 na Fase 1.
 */
describe('Auth HTTP characterization (baseline Fase 0)', () => {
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

  it('POST /auth/login com tipos inválidos retorna 500 INTERNAL_ERROR (bug atual)', async () => {
    const res = await request(server)
      .post('/auth/login')
      .send({ email: 123, senha: 123 })
      .expect(500);

    expect((res.body as ErrorResponse).error).toBe('INTERNAL_ERROR');
    expect((res.body as ErrorResponse).stack).toBeUndefined();
  });

  it('POST /auth/register sem campos retorna 500 INTERNAL_ERROR (bug atual)', async () => {
    const res = await request(server)
      .post('/auth/register')
      .send({})
      .expect(500);

    expect((res.body as ErrorResponse).error).toBe('INTERNAL_ERROR');
    expect((res.body as ErrorResponse).stack).toBeUndefined();
  });

  it('POST /auth/forgot-password sem e-mail retorna 500 INTERNAL_ERROR (bug atual)', async () => {
    const res = await request(server)
      .post('/auth/forgot-password')
      .send({})
      .expect(500);

    expect((res.body as ErrorResponse).error).toBe('INTERNAL_ERROR');
    expect((res.body as ErrorResponse).stack).toBeUndefined();
  });

  it('POST /auth/reset-password com token válido e sem nova senha retorna 500 INTERNAL_ERROR (bug atual)', async () => {
    const recoveryService = app.get(RecoveryService);
    const token = recoveryService.generateToken('admin@ueg.br');

    const res = await request(server)
      .post('/auth/reset-password')
      .send({ token })
      .expect(500);

    expect((res.body as ErrorResponse).error).toBe('INTERNAL_ERROR');
    expect((res.body as ErrorResponse).stack).toBeUndefined();
  });

  it('POST /auth/reset-password com token inválido retorna 400 AUTH_INVALID_TOKEN', async () => {
    const res = await request(server)
      .post('/auth/reset-password')
      .send({ token: 'token-invalido', newPassword: '123456' })
      .expect(400);

    expect((res.body as ErrorResponse).error).toBe('AUTH_INVALID_TOKEN');
  });
});

import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../app.module';
import { DataSource, IsNull } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { UsuarioOrmEntity } from '../users/infrastructure/persistence/entities/usuario.orm-entity';
import { RecuperacaoSenha } from './infrastructure/entities/recuperacao-senha.entity';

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
  exigeAlteracaoSenha?: boolean;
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

  beforeAll(async () => {
    process.env.JWT_SECRET = 'auth-characterization-secret-12345';
    process.env.ADMIN_EMAIL = 'admin@ueg.br';
    process.env.ADMIN_PASSWORD = 'AdminPassword123!';
    process.env.ADMIN_CPF = '529.982.247-25';
    process.env.ADMIN_DATA_NASCIMENTO = '1970-01-01';
    process.env.ADMIN_TELEFONE = '62999991234';
    process.env.ADMIN_CEP = '74000-000';
    process.env.ADMIN_ENDERECO = 'Rua do Administrador, 1';
    process.env.ADMIN_BAIRRO = 'Centro';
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
  }, 30000);

  it('POST /auth/login retorna 201 com access_token no sucesso', async () => {
    const res = await request(server)
      .post('/auth/login')
      .send({ email: 'admin@ueg.br', senha: 'AdminPassword123!' })
      .expect(201);

    expect((res.body as LoginResponse).access_token).toEqual(
      expect.any(String),
    );
    expect((res.body as LoginResponse).exigeAlteracaoSenha).toBe(false);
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

  it('POST /auth/register não permite auto-cadastro público', async () => {
    await request(server)
      .post('/auth/register')
      .send({ email: 'novo@ueg.br', nome: 'Novo', senha: 'SenhaForte123!' })
      .expect(404);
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
      message: 'Código enviado para o e-mail caso seja cadastrado.',
    });
  });

  async function criarCodigoConhecido(
    email: string,
    codigo = '123456',
  ): Promise<number> {
    const dataSource = app.get(DataSource);
    const usuario = await dataSource
      .getRepository(UsuarioOrmEntity)
      .findOneOrFail({ where: { email } });
    const repositorio = dataSource.getRepository(RecuperacaoSenha);

    await repositorio.update(
      { usuarioId: usuario.id, usadoEm: IsNull() },
      { usadoEm: new Date() },
    );
    await repositorio.save(
      repositorio.create({
        usuarioId: usuario.id,
        codigoHash: await bcrypt.hash(codigo, 10),
        expiraEm: new Date(Date.now() + 5 * 60 * 1000),
        tentativas: 0,
        usadoEm: null,
      }),
    );

    return usuario.id;
  }

  it('POST /auth/reset-password sem nova senha retorna 400 VALIDATION_ERROR', async () => {
    const res = await request(server)
      .post('/auth/reset-password')
      .send({ email: 'admin@ueg.br', codigo: '123456' })
      .expect(400);

    const body = res.body as ErrorResponse;
    expect(body.error).toBe('VALIDATION_ERROR');
    expect(body.stack).toBeUndefined();
    expect(body.details?.map((detail) => detail.field)).toContain(
      'novaSenha',
    );
  });

  it('POST /auth/reset-password com nova senha curta retorna 400 VALIDATION_ERROR', async () => {
    const res = await request(server)
      .post('/auth/reset-password')
      .send({
        email: 'admin@ueg.br',
        codigo: '123456',
        novaSenha: '123',
        confirmarNovaSenha: '123',
      })
      .expect(400);

    const body = res.body as ErrorResponse;
    expect(body.error).toBe('VALIDATION_ERROR');
    expect(body.details?.map((detail) => detail.field)).toContain(
      'novaSenha',
    );
  });

  it('POST /auth/reset-password com código inválido retorna 400 AUTH_RECOVERY_CODE_INVALID', async () => {
    const res = await request(server)
      .post('/auth/reset-password')
      .send({
        email: 'admin@ueg.br',
        codigo: '000000',
        novaSenha: 'NovaSenha@123',
        confirmarNovaSenha: 'NovaSenha@123',
      })
      .expect(400);

    expect((res.body as ErrorResponse).error).toBe(
      'AUTH_RECOVERY_CODE_INVALID',
    );
  });

  it('POST /users/:id/reset-password define senha temporária e força a troca', async () => {
    const login = await request(server)
      .post('/auth/login')
      .send({ email: 'admin@ueg.br', senha: 'AdminPassword123!' })
      .expect(201);
    const adminToken = (login.body as LoginResponse).access_token;

    const criado = await request(server)
      .post('/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nomeCompleto: 'Funcionário Reset',
        email: 'funcionario.reset@ueg.br',
        cpf: '11144477735',
        dataNascimento: '1992-03-15',
        telefone: '62988887777',
        cep: '74000-000',
        endereco: 'Rua do Reset, 10',
        bairro: 'Centro',
        senha: 'SenhaInicial@123',
        perfil: 1,
      })
      .expect(201);
    const usuarioId = (criado.body as { id: number }).id;

    const res = await request(server)
      .post(`/users/${usuarioId}/reset-password`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        novaSenha: 'Temporaria@123',
        confirmarNovaSenha: 'Temporaria@123',
      })
      .expect(201);

    expect(res.body).toEqual({
      message:
        'Senha temporária definida com sucesso. O usuário deverá trocá-la no próximo login.',
    });

    const loginTemporario = await request(server)
      .post('/auth/login')
      .send({ email: 'funcionario.reset@ueg.br', senha: 'Temporaria@123' })
      .expect(201);

    expect((loginTemporario.body as LoginResponse).exigeAlteracaoSenha).toBe(
      true,
    );
  });

  it('POST /users/:id/reset-password com usuário inexistente retorna 404 USUARIO_NAO_ENCONTRADO', async () => {
    const login = await request(server)
      .post('/auth/login')
      .send({ email: 'admin@ueg.br', senha: 'AdminPassword123!' })
      .expect(201);
    const adminToken = (login.body as LoginResponse).access_token;

    const res = await request(server)
      .post('/users/999999/reset-password')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        novaSenha: 'Temporaria@123',
        confirmarNovaSenha: 'Temporaria@123',
      })
      .expect(404);

    expect((res.body as ErrorResponse).error).toBe('USUARIO_NAO_ENCONTRADO');
  });

  it('POST /auth/verify-recovery-code valida o código conhecido', async () => {
    await criarCodigoConhecido('admin@ueg.br', '654321');

    const res = await request(server)
      .post('/auth/verify-recovery-code')
      .send({ email: 'admin@ueg.br', codigo: '654321' })
      .expect(200);

    expect(res.body).toEqual(
      expect.objectContaining({ valido: true }),
    );
  });

  it('POST /auth/reset-password com código válido redefine a senha e consome o código', async () => {
    await criarCodigoConhecido('admin@ueg.br', '123456');

    const res = await request(server)
      .post('/auth/reset-password')
      .send({
        email: 'admin@ueg.br',
        codigo: '123456',
        novaSenha: 'NovaSenhaAdmin@123',
        confirmarNovaSenha: 'NovaSenhaAdmin@123',
      })
      .expect(201);

    expect(res.body).toEqual({ message: 'Senha redefinida com sucesso.' });

    const login = await request(server)
      .post('/auth/login')
      .send({ email: 'admin@ueg.br', senha: 'NovaSenhaAdmin@123' })
      .expect(201);

    expect((login.body as LoginResponse).access_token).toEqual(
      expect.any(String),
    );

    const reutilizacao = await request(server)
      .post('/auth/reset-password')
      .send({
        email: 'admin@ueg.br',
        codigo: '123456',
        novaSenha: 'OutraSenha@123',
        confirmarNovaSenha: 'OutraSenha@123',
      })
      .expect(400);

    expect((reutilizacao.body as ErrorResponse).error).toBe(
      'AUTH_RECOVERY_CODE_INVALID',
    );
  });

  it('POST /auth/change-password-first-access atualiza a senha temporária do administrador', async () => {
    const repository = app.get(DataSource).getRepository(UsuarioOrmEntity);
    const senhaInicial = 'AdminPassword123!';
    const senhaHash = await bcrypt.hash(senhaInicial, 10);
    const atualizacao = await repository.update(
      { email: 'admin@ueg.br' },
      { senhaHash, senhaTrocada: false, senhaProvisoria: true },
    );
    expect(atualizacao.affected).toBe(1);

    const login = await request(server)
      .post('/auth/login')
      .send({ email: 'admin@ueg.br', senha: senhaInicial })
      .expect(201);
    expect((login.body as LoginResponse).exigeAlteracaoSenha).toBe(true);
    const token = (login.body as LoginResponse).access_token;

    const respostaTroca = await request(server)
      .post('/auth/change-password-first-access')
      .set('Authorization', `Bearer ${token}`)
      .send({
        novaSenha: 'SenhaInicialAtualizada@123',
        confirmarNovaSenha: 'SenhaInicialAtualizada@123',
      })
      .expect(200);
    expect(respostaTroca.body).toEqual(
      expect.objectContaining({
        message: 'Nova senha cadastrada com sucesso!',
        access_token: expect.any(String),
        exigeAlteracaoSenha: false,
      }),
    );

    const usuarioAtualizado = await repository.findOne({
      where: { email: 'admin@ueg.br' },
    });
    expect(usuarioAtualizado?.senhaTrocada).toBe(true);
    expect(usuarioAtualizado?.senhaProvisoria).toBe(false);

    const novoLogin = await request(server)
      .post('/auth/login')
      .send({ email: 'admin@ueg.br', senha: 'SenhaInicialAtualizada@123' })
      .expect(201);
    expect((novoLogin.body as LoginResponse).exigeAlteracaoSenha).toBe(false);
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

describe('Swagger / OpenAPI Configuration', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-swagger-secret-key-12345';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('should generate a valid OpenAPI document containing all endpoints and tags', () => {
    const config = new DocumentBuilder()
      .setTitle('API do Ticket Cultural')
      .setDescription('Documentação da API do Ticket Cultural')
      .setVersion('1.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          in: 'header',
        },
        'JWT-auth',
      )
      .build();

    const document = SwaggerModule.createDocument(app, config);

    expect(document).toBeDefined();
    expect(document.openapi).toMatch(/^3\./);
    expect(document.info.title).toBe('API do Ticket Cultural');

    // Check security schemes
    expect(document.components?.securitySchemes?.['JWT-auth']).toBeDefined();

    // Check paths for existing controllers
    const paths = Object.keys(document.paths);
    expect(paths).toContain('/auth/login');
    expect(paths).toContain('/auth/me/roles');
    expect(paths).toContain('/auth/forgot-password');
    expect(paths).toContain('/auth/verify-recovery-code');
    expect(paths).toContain('/auth/reset-password');
    expect(paths).toContain('/auth/logout');
    expect(paths).toContain('/auth/change-password-first-access');
    expect(paths).toContain('/roles');
    expect(paths).toContain('/');

    // Check generic CRUD paths
    expect(paths).toContain('/perfis');
    expect(paths).toContain('/perfis/{id}');
    expect(paths).toContain('/users');
    expect(paths).toContain('/users/{id}');
    expect(paths).toContain('/users/{id}/activate');
    expect(paths).toContain('/users/{id}/reset-password');
    expect(paths).toContain('/auditoria/logs-acesso');

    const perfisGet = document.paths['/perfis']?.get;
    expect(perfisGet).toBeDefined();
    expect(perfisGet?.tags).toContain('perfis');

    const usersActivate = document.paths['/users/{id}/activate']?.patch;
    expect(usersActivate).toBeDefined();
    expect(usersActivate?.tags).toContain('users');
    expect(usersActivate?.summary).toBe('Reativar usuário pelo ID numérico');
  });
});

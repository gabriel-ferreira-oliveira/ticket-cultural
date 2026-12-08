import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const httpAdapter = app.getHttpAdapter().getInstance() as {
    set: (setting: string, value: unknown) => void;
  };
  httpAdapter.set('etag', false);

  const origensPadrao = [
    process.env.FRONTEND_URL?.trim() || 'http://localhost:4200',
    'http://localhost:4300',
  ];
  const origensConfiguradas = process.env.CORS_ORIGIN
    ?.split(',')
    .map((origem) => origem.trim())
    .filter(Boolean);
  const origensPermitidas = [
    ...new Set(
      origensConfiguradas?.length ? origensConfiguradas : origensPadrao,
    ),
  ];

  app.enableCors({
    origin: origensPermitidas,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  const config = new DocumentBuilder()
    .setTitle('API do Ticket Cultural')
    .setDescription(
      'Documentação da API do Ticket Cultural, com autenticação, permissões, módulos administrativos e gestão de assentos do Teatro Municipal.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Insira o token JWT no formato: Bearer <token>',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();

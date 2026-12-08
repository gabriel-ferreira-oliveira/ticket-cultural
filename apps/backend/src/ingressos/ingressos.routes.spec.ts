import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ESPECTADOR_PORT } from './application/ports/espectador.port';
import { EspectadoresIngressoController } from './infrastructure/http/espectadores-ingresso.controller';
import { IngressosController } from './ingressos.controller';
import { IngressosModule } from './ingressos.module';
import { IngressosService } from './ingressos.service';

describe('IngressosModule routes', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const controllers = Reflect.getMetadata('controllers', IngressosModule);
    const moduleBuilder = Test.createTestingModule({
      controllers,
      providers: [
        { provide: IngressosService, useValue: {} },
        {
          provide: ESPECTADOR_PORT,
          useValue: {
            buscarPorCpfOuNome: jest.fn().mockResolvedValue([
              {
                id: 1,
                nome: 'Amanda Exemplo',
                cpf: '42519865040',
                dataNascimento: new Date('2001-01-24T00:00:00.000Z'),
                ativo: true,
                necessidade: null,
                dependentes: [],
              },
            ]),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true });
    const moduleRef = await moduleBuilder.compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('routes spectator search before the generic numeric ingress ID route', async () => {
    await request(app.getHttpServer())
      .get('/ingressos/espectadores')
      .query({ termo: '425.198.650-40' })
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual([
          expect.objectContaining({
            id: 1,
            nome: 'Amanda Exemplo',
            cpf: '42519865040',
          }),
        ]);
      });

    expect(
      Reflect.getMetadata('controllers', IngressosModule),
    ).toEqual([EspectadoresIngressoController, IngressosController]);
  });
});

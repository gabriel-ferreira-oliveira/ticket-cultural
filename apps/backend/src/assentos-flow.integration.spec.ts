import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { join } from 'path';
import { tmpdir } from 'os';
import { unlinkSync, existsSync } from 'fs';
import { DataSource } from 'typeorm';
import { AppModule } from './app.module';
import { dataSourceOptions } from './database/data-source';
import { SeedAssentosService } from './assentos/infrastructure/seed/seed-assentos.service';
import { Assento } from './assentos/entities/assento.entity';

interface LoginResponse {
  access_token: string;
}

interface AssentoResponse {
  id: string;
  fila: string;
  numero: number;
  identificacao: string;
  tipo: string;
  preferencial: boolean;
  temIngresso?: boolean;
  temIngressoFuturo?: boolean;
  version: number;
}

interface PageResponse<T> {
  items: T[];
  total: number;
}

interface BloqueioResponse {
  id: string;
  assentoId: string;
  desbloqueadoEm: string | null;
  version: number;
}

describe('Assentos HTTP Integration', () => {
  let app: INestApplication;
  let server: Parameters<typeof request>[0];
  let dbPath: string;
  let adminToken: string;
  let assentoA1: AssentoResponse;
  let bloqueio: BloqueioResponse;

  beforeAll(async () => {
    dbPath = join(tmpdir(), `assentos-flow-test-${Date.now()}.sqlite`);
    if (existsSync(dbPath)) {
      unlinkSync(dbPath);
    }

    (dataSourceOptions as { database: string }).database = dbPath;
    process.env.DATABASE_NAME = dbPath;
    process.env.JWT_SECRET = 'assentos-integration-secret-12345';
    process.env.ADMIN_EMAIL = 'admin@ueg.br';
    process.env.ADMIN_PASSWORD = 'adminPassword123';
    process.env.EMAIL_DISABLED = 'true';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(SeedAssentosService)
      .useValue({ onApplicationBootstrap: () => Promise.resolve() })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    server = app.getHttpServer() as Parameters<typeof request>[0];

    const login = await request(server)
      .post('/auth/login')
      .send({ email: 'admin@ueg.br', senha: 'adminPassword123' })
      .expect(201);
    adminToken = (login.body as LoginResponse).access_token;
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (existsSync(dbPath)) {
      unlinkSync(dbPath);
    }
  });

  it('1. cria assento, rejeita duplicado e consulta lista/detalhe', async () => {
    const criado = await request(server)
      .post('/assentos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ identificacao: 'A1', tipo: 'SIMPLES' })
      .expect(201);

    assentoA1 = criado.body as AssentoResponse;
    expect(assentoA1.identificacao).toBe('A1');
    expect(assentoA1.preferencial).toBe(false);

    await request(server)
      .post('/assentos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ identificacao: 'A01', tipo: 'SIMPLES' })
      .expect(409);

    const lista = await request(server)
      .get('/assentos?page=1&limit=10')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect((lista.body as PageResponse<AssentoResponse>).total).toBe(1);

    const detalhe = await request(server)
      .get(`/assentos/${assentoA1.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect((detalhe.body as AssentoResponse).id).toBe(assentoA1.id);
    expect((detalhe.body as AssentoResponse).temIngresso).toBe(false);
    expect((detalhe.body as AssentoResponse).temIngressoFuturo).toBe(false);

    const layout = await request(server)
      .get('/assentos/layout')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const assentosLayout = layout.body as {
      fila: string;
      exibirNoMapa: boolean;
    }[];
    expect(assentosLayout).toHaveLength(390);
    expect(
      assentosLayout
        .filter((assento) => assento.fila === 'IMP')
        .every((assento) => !assento.exibirNoMapa),
    ).toBe(true);

    await request(server).get('/assentos').expect(401);
  });

  it('2. prévia e lote respeitam conflito e atomicidade', async () => {
    const previa = await request(server)
      .post('/assentos/lotes/previa')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ prefixo: 'A', inicio: 1, fim: 3, tipo: 'SIMPLES' })
      .expect(201);

    expect((previa.body as { conflitos: string[] }).conflitos).toEqual(['A1']);

    await request(server)
      .post('/assentos/lotes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ prefixo: 'A', inicio: 1, fim: 3, tipo: 'SIMPLES' })
      .expect(409);

    const lote = await request(server)
      .post('/assentos/lotes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ prefixo: 'B', inicio: 1, fim: 3, tipo: 'SIMPLES' })
      .expect(201);

    expect(lote.body as AssentoResponse[]).toHaveLength(3);
  });

  it('3. altera preferencial e respeita version', async () => {
    const alterado = await request(server)
      .patch(`/assentos/${assentoA1.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ preferencial: true, version: assentoA1.version })
      .expect(200);

    expect((alterado.body as AssentoResponse).preferencial).toBe(true);
    expect((alterado.body as AssentoResponse).version).toBe(2);

    await request(server)
      .patch(`/assentos/${assentoA1.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ preferencial: false, version: 1 })
      .expect(409);
  });

  it('4. bloqueia, rejeita sobreposição e desbloqueia', async () => {
    const criado = await request(server)
      .post('/bloqueios')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        assentoIds: [assentoA1.id],
        motivo: 'MANUTENCAO',
        abrangencia: 'TODOS',
      })
      .expect(201);

    bloqueio = (criado.body as BloqueioResponse[])[0];
    expect(bloqueio.desbloqueadoEm).toBeNull();

    await request(server)
      .post('/bloqueios')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        assentoIds: [assentoA1.id],
        motivo: 'MANUTENCAO',
        abrangencia: 'TODOS',
      })
      .expect(409);

    const ativos = await request(server)
      .get('/bloqueios?ativo=true')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect((ativos.body as PageResponse<BloqueioResponse>).total).toBe(1);

    const inativos = await request(server)
      .get('/bloqueios?ativo=false')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect((inativos.body as PageResponse<BloqueioResponse>).total).toBe(0);

    const desbloqueado = await request(server)
      .post('/bloqueios/desbloqueio')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ bloqueioIds: [bloqueio.id] })
      .expect(201);

    expect(
      (desbloqueado.body as BloqueioResponse[])[0].desbloqueadoEm,
    ).not.toBeNull();

    const ativosDepois = await request(server)
      .get('/bloqueios?ativo=true')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect((ativosDepois.body as PageResponse<BloqueioResponse>).total).toBe(0);
  });

  it('5. mapa responde 404 enquanto não há evento', async () => {
    const dataSource = app.get(DataSource);
    const total = await dataSource.getRepository(Assento).count();
    expect(total).toBeGreaterThan(0);

    await request(server)
      .get('/eventos/00000000-0000-4000-8000-000000000000/mapa')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
  });
});

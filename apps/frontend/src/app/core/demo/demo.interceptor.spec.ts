import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { demoInterceptor } from './demo.interceptor';

describe('API de demonstração', () => {
  let http: HttpClient;
  const url = environment.apiUrl;
  const useMockApiOriginal = environment.useMockApi;

  beforeEach(() => {
    environment.useMockApi = true;
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([demoInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    environment.useMockApi = useMockApiOriginal;
  });

  it('autentica funcionário e devolve permissões restritas', async () => {
    const login = await firstValueFrom(
      http.post<{ access_token: string }>(`${url}/auth/login`, {
        email: 'funcionario@demo.local',
        senha: 'Demo@123',
      }),
    );
    const headers = { Authorization: `Bearer ${login.access_token}` };
    const resultado = await firstValueFrom(
      http.get<{ roles: string[] }>(`${url}/auth/me/roles`, { headers }),
    );
    expect(resultado.roles).toContain('users:read');
    expect(resultado.roles).not.toContain('users:create');
    await expect(firstValueFrom(http.post(`${url}/users`, {}, { headers }))).rejects.toMatchObject({
      status: 403,
    });
  });

  it('permite buscar usuários como administrador e rejeita senha inválida', async () => {
    const login = await firstValueFrom(
      http.post<{ access_token: string }>(`${url}/auth/login`, {
        email: 'admin@demo.local',
        senha: 'Demo@123',
      }),
    );
    const headers = { Authorization: `Bearer ${login.access_token}` };
    const roles = await firstValueFrom(
      http.get<{ roles: string[] }>(`${url}/auth/me/roles`, { headers }),
    );
    expect(roles.roles).toContain('organizadores:read');

    const organizadores = await firstValueFrom(
      http.get<{
        items: { sigla: string }[];
        total: number;
        page: number;
        limit: number;
      }>(`${url}/organizadores`, { headers, params: { page: '1', limit: '10' } }),
    );
    expect(organizadores.items.map((item) => item.sigla)).toEqual(['SECULT']);
    expect(organizadores.total).toBe(1);

    const lista = await firstValueFrom(
      http.get<{ dados: { id: number }[] }>(`${url}/users`, {
        headers,
      }),
    );
    expect(lista.dados).toHaveLength(10);
    await expect(
      firstValueFrom(
        http.post(`${url}/auth/login`, { email: 'admin@demo.local', senha: 'incorreta' }),
      ),
    ).rejects.toBeInstanceOf(HttpErrorResponse);
  });

  it('não permite que funcionário consulte organizadores no modo de demonstração', async () => {
    const login = await firstValueFrom(
      http.post<{ access_token: string }>(`${url}/auth/login`, {
        email: 'funcionario@demo.local',
        senha: 'Demo@123',
      }),
    );

    await expect(
      firstValueFrom(
        http.get(`${url}/organizadores`, {
          headers: { Authorization: `Bearer ${login.access_token}` },
        }),
      ),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('filtra usuários por nome e CPF formatado', async () => {
    const login = await firstValueFrom(
      http.post<{ access_token: string }>(`${url}/auth/login`, {
        email: 'admin@demo.local',
        senha: 'Demo@123',
      }),
    );
    const headers = { Authorization: `Bearer ${login.access_token}` };
    const porNome = await firstValueFrom(
      http.get<{ dados: { id: number }[] }>(`${url}/users`, {
        headers,
        params: { search: 'funcionario' },
      }),
    );
    const porCpf = await firstValueFrom(
      http.get<{ dados: { id: number }[] }>(`${url}/users`, {
        headers,
        params: { search: '111.444.777-35' },
      }),
    );
    expect(porNome.dados.map((u) => u.id)).toEqual([2]);
    expect(porCpf.dados.map((u) => u.id)).toEqual([2]);
  });

  it('pagina os dez usuários e só retorna CPF para administrador', async () => {
    const admin = await firstValueFrom(
      http.post<{ access_token: string }>(`${url}/auth/login`, {
        email: 'admin@demo.local',
        senha: 'Demo@123',
      }),
    );
    const funcionario = await firstValueFrom(
      http.post<{ access_token: string }>(`${url}/auth/login`, {
        email: 'funcionario@demo.local',
        senha: 'Demo@123',
      }),
    );
    const pagina = (token: string, page: string) =>
      firstValueFrom(
        http.get<{ dados: { id: number; cpf?: string }[]; total: number }>(`${url}/users`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { page, limit: '5' },
        }),
      );
    const primeira = await pagina(admin.access_token, '1');
    const segunda = await pagina(admin.access_token, '2');
    const restrita = await pagina(funcionario.access_token, '1');
    expect(primeira.total).toBe(10);
    expect(primeira.dados).toHaveLength(5);
    expect(segunda.dados).toHaveLength(5);
    expect(primeira.dados[0].cpf).toBeDefined();
    expect(restrita.dados[0].cpf).toBeUndefined();
  });
});

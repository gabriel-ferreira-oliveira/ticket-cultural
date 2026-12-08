import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { throwError, of } from 'rxjs';
import { environment } from '../../../environments/environment';

interface DemoUsuario {
  id: number;
  nomeCompleto: string;
  email: string;
  cpf: string;
  dataNascimento: string;
  telefone: string;
  cep: string;
  endereco: string;
  bairro: string;
  perfil: 1 | 2;
  ativo: boolean;
}

interface DemoOrganizador {
  id: string;
  nome: string;
  sigla: string;
  contato: string;
  email: string;
  ativo: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  ultimoUsuarioId: number | null;
}

const usuarios: DemoUsuario[] = [
  {
    id: 1,
    nomeCompleto: 'Admin Demo',
    email: 'admin@demo.local',
    cpf: '52998224725',
    dataNascimento: '1985-05-10',
    telefone: '62999990001',
    cep: '74000000',
    endereco: 'Rua das Flores, 1',
    bairro: 'Centro',
    perfil: 2,
    ativo: true,
  },
  {
    id: 2,
    nomeCompleto: 'Funcionario Demo',
    email: 'funcionario@demo.local',
    cpf: '11144477735',
    dataNascimento: '1990-04-12',
    telefone: '62999990002',
    cep: '74000000',
    endereco: 'Rua das Flores, 2',
    bairro: 'Centro',
    perfil: 1,
    ativo: true,
  },
  {
    id: 3,
    nomeCompleto: 'Ana Exemplo',
    email: 'ana@demo.local',
    cpf: '10123456703',
    dataNascimento: '1991-03-10',
    telefone: '62999990003',
    cep: '74000000',
    endereco: 'Rua Exemplo, 3',
    bairro: 'Centro',
    perfil: 1,
    ativo: true,
  },
  {
    id: 4,
    nomeCompleto: 'Bruno Exemplo',
    email: 'bruno@demo.local',
    cpf: '10123456886',
    dataNascimento: '1992-04-10',
    telefone: '62999990004',
    cep: '74000000',
    endereco: 'Rua Exemplo, 4',
    bairro: 'Centro',
    perfil: 1,
    ativo: true,
  },
  {
    id: 5,
    nomeCompleto: 'Carla Exemplo',
    email: 'carla@demo.local',
    cpf: '10123456967',
    dataNascimento: '1993-05-10',
    telefone: '62999990005',
    cep: '74000000',
    endereco: 'Rua Exemplo, 5',
    bairro: 'Centro',
    perfil: 1,
    ativo: true,
  },
  {
    id: 6,
    nomeCompleto: 'Diego Exemplo',
    email: 'diego@demo.local',
    cpf: '10123457009',
    dataNascimento: '1994-06-10',
    telefone: '62999990006',
    cep: '74000000',
    endereco: 'Rua Exemplo, 6',
    bairro: 'Centro',
    perfil: 1,
    ativo: true,
  },
  {
    id: 7,
    nomeCompleto: 'Elisa Exemplo',
    email: 'elisa@demo.local',
    cpf: '10123457181',
    dataNascimento: '1995-07-10',
    telefone: '62999990007',
    cep: '74000000',
    endereco: 'Rua Exemplo, 7',
    bairro: 'Centro',
    perfil: 1,
    ativo: true,
  },
  {
    id: 8,
    nomeCompleto: 'Fabio Exemplo',
    email: 'fabio@demo.local',
    cpf: '10123457262',
    dataNascimento: '1988-08-10',
    telefone: '62999990008',
    cep: '74000000',
    endereco: 'Rua Exemplo, 8',
    bairro: 'Centro',
    perfil: 2,
    ativo: true,
  },
  {
    id: 9,
    nomeCompleto: 'Gabriela Exemplo',
    email: 'gabriela@demo.local',
    cpf: '10123457343',
    dataNascimento: '1987-09-10',
    telefone: '62999990009',
    cep: '74000000',
    endereco: 'Rua Exemplo, 9',
    bairro: 'Centro',
    perfil: 2,
    ativo: true,
  },
  {
    id: 10,
    nomeCompleto: 'Hugo Exemplo',
    email: 'hugo@demo.local',
    cpf: '10123457424',
    dataNascimento: '1986-10-10',
    telefone: '62999990010',
    cep: '74000000',
    endereco: 'Rua Exemplo, 10',
    bairro: 'Centro',
    perfil: 2,
    ativo: true,
  },
];
const senhaDemo = 'Demo@123';
const rolesFuncionario = ['users:read', 'users:update-self'];
const rolesAdmin = [
  ...rolesFuncionario,
  'users:create',
  'users:update',
  'users:delete',
  'users:activate',
  'users:reset-password',
  'perfis:read',
  'organizadores:read',
];
const organizadores: DemoOrganizador[] = [
  {
    id: 'demo-organizador-secult',
    nome: 'Secretaria de Estado da Cultura',
    sigla: 'SECULT',
    contato: '(62) 0000-0000',
    email: 'contato@secult.go.gov.br',
    ativo: true,
    version: 1,
    createdAt: '2026-01-01T12:00:00.000Z',
    updatedAt: '2026-01-01T12:00:00.000Z',
    deletedAt: null,
    ultimoUsuarioId: null,
  },
];
const resumo = ({ id, nomeCompleto, email, telefone, perfil, ativo }: DemoUsuario) => ({
  id,
  nomeCompleto,
  email,
  telefone,
  perfil,
  ativo,
});
const erro = (status: number, message: string) =>
  throwError(() => new HttpErrorResponse({ status, error: { message } }));
const resposta = (body: unknown, status = 200) => of(new HttpResponse({ status, body }));

export const demoInterceptor: HttpInterceptorFn = (req, next) => {
  if (environment.production || !environment.useMockApi) return next(req);
  const url = new URL(req.url, window.location.origin);
  const apiUrl = new URL(environment.apiUrl, window.location.origin);
  if (
    url.origin !== apiUrl.origin ||
    !url.pathname.startsWith(apiUrl.pathname.replace(/\/$/, '') + '/')
  )
    return next(req);
  const path = url.pathname.slice(apiUrl.pathname.replace(/\/$/, '').length);
  const body =
    typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};

  if (path === '/auth/login' && req.method === 'POST') {
    const email = typeof body['email'] === 'string' ? body['email'].trim().toLowerCase() : '';
    const usuario = usuarios.find((u) => u.email === email && u.ativo);
    if (!usuario || body['senha'] !== senhaDemo || usuario.id > 2)
      return erro(401, 'E-mail ou senha inválidos');
    const payload = btoa(
      JSON.stringify({
        sub: usuario.id,
        email: usuario.email,
        nome: usuario.nomeCompleto,
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    );
    return resposta({ access_token: `demo.${payload}.demo` });
  }
  if (path === '/auth/forgot-password' && req.method === 'POST') {
    return resposta({
      message:
        'Demonstração: se o e-mail estiver cadastrado, receberá instruções. Nenhum e-mail foi enviado.',
    });
  }

  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  let id = 0;
  try {
    const partes = token.split('.');
    if (partes[0] === 'demo' && partes[2] === 'demo') {
      const payload: unknown = JSON.parse(atob(partes[1]));
      if (
        typeof payload === 'object' &&
        payload !== null &&
        'sub' in payload &&
        'exp' in payload &&
        typeof payload.exp === 'number' &&
        payload.exp * 1000 > Date.now()
      )
        id = Number(payload.sub);
    }
  } catch {
    id = 0;
  }
  const ator = usuarios.find((u) => u.id === id && u.ativo);
  if (!ator) return erro(401, 'Sessão inválida ou expirada');
  const admin = ator.perfil === 2;
  
  if (path === '/auth/me/roles' && req.method === 'GET') {
  return resposta({
    roles: admin ? rolesAdmin : rolesFuncionario,
    perfil: ator.perfil,
  });
}

  if (path === '/organizadores' && req.method === 'GET') {
    if (!admin) return erro(403, 'Acesso negado');
    const pagina = Math.max(1, Number(req.params.get('page')) || 1);
    const limite = Math.max(1, Math.min(5000, Number(req.params.get('limit')) || 10));
    const ativo = req.params.get('ativo__eq') !== 'false';
    const registros = organizadores.filter((organizador) => organizador.ativo === ativo);
    return resposta({
      items: registros.slice((pagina - 1) * limite, pagina * limite),
      total: registros.length,
      page: pagina,
      limit: limite,
    });
  }

  if (path === '/users/verificar-duplicidade' && req.method === 'POST') {
    const campo = body['campo'];
    const valor = body['valor'];
    const alvo = body['usuarioId'];
    if (
      (campo !== 'email' && campo !== 'cpf' && campo !== 'telefone') ||
      typeof valor !== 'string' ||
      (alvo !== null && (!Number.isSafeInteger(alvo) || Number(alvo) <= 0))
    )
      return erro(400, 'Dados inválidos');
    if (!admin && (alvo !== ator.id || campo === 'cpf')) return erro(403, 'Acesso negado');
    const normalizado = campo === 'email' ? valor.trim().toLowerCase() : valor.replace(/\D/g, '');
    return resposta({ duplicado: usuarios.some((u) => u.id !== alvo && u[campo] === normalizado) });
  }

  if (path === '/users' && req.method === 'GET') {
    const busca = (req.params.get('search') ?? '').toLowerCase().trim();
    const digitos = busca.replace(/\D/g, '');
    const pagina = Math.max(1, Number(req.params.get('page')) || 1);
    const limite = Math.max(1, Math.min(100, Number(req.params.get('limit')) || 20));
    const ativo = req.params.get('ativo') !== 'false';
    const encontrados = usuarios.filter(
      (u) =>
        u.ativo === ativo &&
        (!busca ||
          u.nomeCompleto.toLowerCase().includes(busca) ||
          u.email.toLowerCase().includes(busca) ||
          (!!digitos && u.cpf.includes(digitos))),
    );
    return resposta({
      dados: encontrados
        .slice((pagina - 1) * limite, pagina * limite)
        .map((u) => ({ ...resumo(u), ...(admin ? { cpf: u.cpf } : {}) })),
      total: encontrados.length,
      pagina,
      limite,
    });
  }
  if (path === '/users' && req.method === 'POST') {
    if (!admin) return erro(403, 'Somente administrador pode cadastrar usuários');
    const campos = [
      'nomeCompleto',
      'email',
      'cpf',
      'dataNascimento',
      'telefone',
      'cep',
      'endereco',
      'bairro',
      'senha',
    ];
    if (
      campos.some((campo) => typeof body[campo] !== 'string' || !(body[campo] as string).trim()) ||
      (body['perfil'] !== 1 && body['perfil'] !== 2)
    )
      return erro(400, 'Preencha todos os campos obrigatórios');
    const email = String(body['email']).trim().toLowerCase();
    const cpf = String(body['cpf']).replace(/\D/g, '');
    const telefone = String(body['telefone']).replace(/\D/g, '');
    if (usuarios.some((u) => u.email === email))
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { error: 'EMAIL_DUPLICADO', message: 'E-mail já cadastrado' },
          }),
      );
    if (usuarios.some((u) => u.cpf === cpf))
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { error: 'CPF_DUPLICADO', message: 'CPF já cadastrado' },
          }),
      );
    if (usuarios.some((u) => u.telefone === telefone))
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { error: 'TELEFONE_DUPLICADO', message: 'Telefone já cadastrado' },
          }),
      );
    const usuario: DemoUsuario = {
      id: Math.max(...usuarios.map((u) => u.id)) + 1,
      nomeCompleto: String(body['nomeCompleto']).trim(),
      email,
      cpf,
      dataNascimento: String(body['dataNascimento']),
      telefone,
      cep: String(body['cep']).replace(/\D/g, ''),
      endereco: String(body['endereco']).trim(),
      bairro: String(body['bairro']).trim(),
      perfil: body['perfil'],
      ativo: true,
    };
    usuarios.push(usuario);
    return resposta(resumo(usuario), 201);
  }
  const match = /^\/users\/(\d+)(?:\/(activate|reset-password))?$/.exec(path);
  if (!match) return erro(404, 'Operação não disponível na demonstração');
  const alvo = usuarios.find((u) => u.id === Number(match[1]));
  if (!alvo) return erro(404, 'Usuário não encontrado');
  const acao = match[2];
  if (req.method === 'GET' && !acao && alvo.ativo)
    return resposta(admin || ator.id === alvo.id ? { ...alvo } : resumo(alvo));
  if (req.method === 'POST' && acao === 'reset-password')
    return admin && alvo.ativo
      ? resposta({ message: 'Solicitação simulada. Nenhum e-mail foi enviado.' })
      : erro(403, 'Acesso negado');
  if (req.method === 'PATCH' && acao === 'activate') {
    if (!admin) return erro(403, 'Acesso negado');
    alvo.ativo = true;
    return resposta({ ...alvo });
  }
  if (req.method === 'DELETE' && !acao) {
    if (!admin || ator.id === alvo.id) return erro(403, 'Não é permitido desativar esta conta');
    if (alvo.perfil === 2 && usuarios.filter((u) => u.ativo && u.perfil === 2).length <= 1)
      return erro(409, 'O sistema precisa de pelo menos um administrador ativo');
    alvo.ativo = false;
    return resposta(null, 204);
  }
  if (req.method === 'PATCH' && !acao && alvo.ativo) {
    if (!admin && ator.id !== alvo.id) return erro(403, 'Você só pode editar sua conta');
    if (
      (!admin && ('cpf' in body || 'perfil' in body)) ||
      (ator.id === alvo.id && 'perfil' in body)
    )
      return erro(403, 'Não é permitido alterar CPF ou perfil');
    if (
      alvo.perfil === 2 &&
      body['perfil'] === 1 &&
      usuarios.filter((u) => u.ativo && u.perfil === 2).length <= 1
    )
      return erro(409, 'O sistema precisa de pelo menos um administrador ativo');
    const alteracoes: Partial<DemoUsuario> = {};
    const campos = [
      'nomeCompleto',
      'email',
      'cpf',
      'dataNascimento',
      'telefone',
      'cep',
      'endereco',
      'bairro',
    ] as const;
    for (const campo of campos) {
      const valor = body[campo];
      if (valor !== undefined) {
        if (typeof valor !== 'string' || !valor.trim())
          return erro(400, 'Preencha os campos obrigatórios');
        alteracoes[campo] =
          campo === 'email'
            ? valor.trim().toLowerCase()
            : ['cpf', 'telefone', 'cep'].includes(campo)
              ? valor.replace(/\D/g, '')
              : valor.trim();
      }
    }
    if (body['perfil'] !== undefined) {
      if (body['perfil'] !== 1 && body['perfil'] !== 2) return erro(400, 'Perfil inválido');
      alteracoes.perfil = body['perfil'];
    }
    for (const campo of ['email', 'cpf', 'telefone'] as const) {
      if (
        alteracoes[campo] &&
        usuarios.some((u) => u.id !== alvo.id && u[campo] === alteracoes[campo])
      ) {
        const nome = campo === 'email' ? 'E-mail' : campo === 'cpf' ? 'CPF' : 'Telefone';
        return throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: {
                error: `${campo.toUpperCase()}_DUPLICADO`,
                message: `${nome} já cadastrado`,
              },
            }),
        );
      }
    }
    Object.assign(alvo, alteracoes);
    return resposta({ ...alvo });
  }
  return erro(404, 'Usuário ou operação não encontrado');
};

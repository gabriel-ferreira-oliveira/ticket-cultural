# Inventário de rotas — baseline Fase 0

Data: 28/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `850153f`

## 1. Convenções

- API sem prefixo global: `http://localhost:3000`.
- Swagger UI: `/api/docs`.
- Autenticação: `Authorization: Bearer <jwt>`.
- JWT atual contém `sub`, `email` e `nome`; **não** contém perfil nem roles.
- Roles efetivas são carregadas do banco por `PermissionsService`.
- Erros seguem `ApiErrorResponse`:

```json
{
  "statusCode": 400,
  "error": "CODIGO_SEMANTICO",
  "message": "Mensagem para o usuário",
  "path": "/rota",
  "timestamp": "2026-11-28T00:00:00.000Z",
  "details": []
}
```

- `details` só aparece quando há erros de campo.
- O CRUD genérico usa `@Operation('recurso:acao')`, que aplica `JwtAuthGuard` e `RolesGuard`.
- `DELETE` do CRUD exige `?version=N` para concorrência otimista.
- Listagens aceitam `page`, `limit`, `sort`, `search` e filtros específicos do recurso.

## 2. Rotas do backend

### 2.1 Saúde

| Método | Rota | Autenticação | Sucesso | Observação |
|---|---|---|---:|---|
| GET | `/` | Pública | 200 | Retorna `Hello World!` |

### 2.2 Autenticação

| Método | Rota | Autenticação | Sucesso | Observação |
|---|---|---|---:|---|
| POST | `/auth/register` | Pública | 201 | Auto-cadastro com `ativo: false`; retorna `id`, `email`, `nome`, `ativo` |
| POST | `/auth/login` | Pública | 201 | Retorna `{ access_token }`; o Swagger declara 200, mas o comportamento real é 201 |
| GET | `/auth/me/roles` | JWT | 200 | Retorna `{ roles: string[] }` ordenado |
| POST | `/auth/forgot-password` | Pública | 201 | Resposta genérica; envia link por e-mail quando o usuário existe |
| POST | `/auth/reset-password` | Pública | 201 | Recebe `token` e `newPassword`; retorna mensagem de sucesso |

### 2.3 Catálogo de permissões

| Método | Rota | Role exigida | Sucesso | Observação |
|---|---|---|---:|---|
| GET | `/roles` | `perfis:read` | 200 | Retorna funcionalidades e ações ativas |
| POST | `/roles/sync` | `perfis:sync` | 200 | Sincroniza o catálogo em código com o banco |

### 2.4 CRUD genérico

Recursos disponíveis: `users`, `perfis`, `categorias`, `filmes`.

Para cada recurso `:resource`:

| Método | Rota | Role exigida | Sucesso | Observação |
|---|---|---|---:|---|
| POST | `/:resource` | `:resource:create` | 201 | Cria registro |
| GET | `/:resource` | `:resource:read` | 200 | Lista paginada |
| GET | `/:resource/meta` | `:resource:read` | 200 | Metadados de busca e formulários |
| GET | `/:resource/meta/filters` | `:resource:read` | 200 | Configuração do SmartFilterBar |
| GET | `/:resource/meta/form` | `:resource:read` | 200 | Schemas de criação e atualização |
| GET | `/:resource/:id` | `:resource:read` | 200 | Busca por UUID |
| PATCH | `/:resource/:id` | `:resource:update` | 200 | Atualização parcial com `version` |
| DELETE | `/:resource/:id?version=N` | `:resource:delete` | 204 | Soft delete com concorrência otimista |

### 2.5 TV pública

| Método | Rota | Autenticação | Sucesso | Observação |
|---|---|---|---:|---|
| GET | `/publico/tv` | Pública | 200 | Snapshot do evento ativo, assentos e destaques |
| GET | `/publico/tv/stream` | Pública | 200 | SSE com `snapshot`, `mapa`, `destaque` e `ping` |
| PUT | `/eventos/:eventoId/destaque` | `assentos:read` | 204 | Publica o conjunto de assentos do guichê |
| DELETE | `/eventos/:eventoId/destaque` | `assentos:read` | 204 | Limpa o destaque do guichê |

O estado do destaque é em memória, com TTL de 10 s e renovação a cada 5 s. Não há banco nem auditoria.

### 2.6 Rotas específicas de usuários

| Método | Rota | Role exigida | Sucesso | Observação |
|---|---|---|---:|---|
| PATCH | `/users/:id/activate` | `users:activate` | 200 | Ativa usuário previamente cadastrado |
| POST | `/users/:id/reset-password` | `users:reset-password` | 201 | Gera token e envia e-mail de recuperação |

## 3. Rotas do frontend

| Rota | Guards | Observação |
|---|---|---|
| `/login` | Pública | Login |
| `/register` | Pública | Auto-cadastro |
| `/forgot-password` | Pública | Solicitação de recuperação |
| `/reset-password` | Pública | Redefinição com token |
| `/access-denied` | Pública | Página de acesso negado |
| `/admin` | `authGuard`, `roleGuard('users:read')` | Listagem administrativa de usuários |
| `/users` | `authGuard`, `roleGuard('users:read')` | Mesma tela de usuários |
| `/perfis` | `authGuard`, `roleGuard('perfis:read')` | CRUD de perfis |
| `/categorias` | `authGuard`, `roleGuard('categorias:read')` | CRUD de categorias |
| `/filmes` | `authGuard`, `roleGuard('filmes:read')` | CRUD de filmes |
| `/assentos` | `authGuard`, `roleGuard('assentos:read')` | Mapa e gestão de assentos |
| `/tv` | Pública | TV do saguão em tela cheia, sem shell |
| `/tv/guiche` | `authGuard`, `roleGuard('assentos:read')` | Guichê de demonstração do destaque |
| `/dashboard` | `authGuard` | Dashboard |
| `/` | Redirecionamento | Vai para `/admin` se tiver `users:read`; senão `/dashboard` |
| `**` | Redirecionamento | Mesmo critério da raiz |

## 4. Contratos que não devem mudar na refatoração

- Nomes e métodos das rotas acima.
- Status de sucesso, inclusive os `201` de login, cadastro, recuperação e reset.
- Formato `ApiErrorResponse`.
- Payload de login (`access_token`) e de `GET /auth/me/roles` (`roles`).
- Formato de paginação do CRUD (`items`, `total` e metadados).
- Regras de soft delete, `version` e `ultimoUsuarioId`.
- Schema SQLite e migrations existentes.
- RBAC dinâmico, sem perfil fixo no JWT.

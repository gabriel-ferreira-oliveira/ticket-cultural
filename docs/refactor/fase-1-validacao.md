# Fase 1 — Validação de entrada e falhas de mailer

Data: 28/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `a49c884` (Fase 0)  
Repositório: `ticket-cultural`

## 1. Objetivo

Eliminar os `500 INTERNAL_ERROR` de autenticação mapeados na [Fase 0](./fase-0-baseline.md), aplicando validação de entrada no adaptador HTTP e tratando falhas de mailer como erro de negócio. Rotas, métodos, status de sucesso, payloads, formato `ApiErrorResponse` e schema SQLite foram preservados, conforme o [ADR-002](../adr/002-preservacao-de-contratos.md).

Esta fase não altera a estrutura hexagonal de forma ampla. A validação global e o tratamento de e-mail são pré-requisitos para as fases seguintes, pois estabilizam o contrato observável antes da extração de casos de uso.

## 2. Mudanças implementadas

### 2.1 Validação global no `AppModule`

Foi criado `AppValidationPipe` em `apps/backend/src/common/pipes/app-validation.pipe.ts` e registrado como `APP_PIPE` no `AppModule`.

- `whitelist: true` e `forbidNonWhitelisted: true`;
- `transform: true`;
- `exceptionFactory` reutiliza `toValidationException`, mantendo `400 VALIDATION_ERROR` com `details: [{ field, message }]`.

O `main.ts` não foi alterado. Como o pipe é provido pelo `AppModule`, ele vale tanto para a aplicação real quanto para testes de integração que sobem o módulo. O `ValidationPipe` manual foi removido de `crud-flow.integration.spec.ts` para evitar duplicação.

### 2.2 DTOs aplicados nas rotas de autenticação

- `ForgotPasswordDto` criado em `apps/backend/src/auth/dto/forgot-password.dto.ts` e usado em `POST /auth/forgot-password`.
- `LoginDto` recebeu `@IsString()` em `email`, alinhando a mensagem de tipo com `senha`.
- `POST /auth/register` e `POST /auth/reset-password` já usavam DTOs; agora eles são efetivamente aplicados pelo pipe global.

### 2.3 Login com tipos inválidos

O `LocalAuthGuard` executa antes dos pipes, portanto o corpo do login não passa pelo `AppValidationPipe`. Para cobrir esse caso sem mudar o comportamento de corpo ausente:

- `LocalStrategy.validate` passou a receber `unknown` e valida `typeof email === 'string'` e `typeof senha === 'string'`;
- tipos inválidos lançam `ValidationException` com detalhes por campo;
- corpo ausente continua retornando `401 UNAUTHORIZED`, pois o Passport não chama `validate` sem credenciais.

### 2.4 Falhas de mailer

`MailerService` agora converte falhas de SMTP e falhas do modo simulação em `BusinessException`:

- código `EMAIL_SEND_FAILED`;
- status `503 SERVICE_UNAVAILABLE`;
- mensagem `Não foi possível enviar o e-mail de recuperação`;
- erro original registrado no log, sem vazar detalhes para o cliente.

Quando o transporter não foi inicializado, o serviço passou a lançar erro em vez de retornar silenciosamente, permitindo que a falha seja convertida e observada.

No fluxo público `POST /auth/forgot-password`, o controller captura especificamente `EMAIL_SEND_FAILED`, remove o token gerado e registra um `warn`. A resposta continua sendo o `201` genérico, evitando enumeração de e-mails. No reset administrativo (`POST /users/:id/reset-password`), o erro é propagado como `503 EMAIL_SEND_FAILED`.

## 3. Matriz antes/depois

| Caso | Antes (Fase 0) | Depois (Fase 1) |
|---|---|---|
| `POST /auth/login` com credenciais válidas | `201` + `access_token` | `201` + `access_token` (inalterado) |
| `POST /auth/login` sem corpo | `401 UNAUTHORIZED` | `401 UNAUTHORIZED` (inalterado) |
| `POST /auth/login` com credenciais erradas | `400 AUTH_INVALID_CREDENTIALS` | `400 AUTH_INVALID_CREDENTIALS` (inalterado) |
| `POST /auth/login` com tipos inválidos | `500 INTERNAL_ERROR` | `400 VALIDATION_ERROR` com `details` para `email` e `senha` |
| `POST /auth/register` sem campos | `500 INTERNAL_ERROR` | `400 VALIDATION_ERROR` com `details` para `email`, `nome` e `senha` |
| `POST /auth/register` com tipos inválidos | `500 INTERNAL_ERROR` | `400 VALIDATION_ERROR` |
| `POST /auth/register` válido | `201` + usuário com `ativo=false` | `201` + usuário com `ativo=false` (inalterado) |
| `POST /auth/forgot-password` sem e-mail | `500 INTERNAL_ERROR` | `400 VALIDATION_ERROR` |
| `POST /auth/forgot-password` com e-mail não textual | `500 INTERNAL_ERROR` | `400 VALIDATION_ERROR` |
| `POST /auth/forgot-password` com e-mail inexistente | `201` genérico | `201` genérico (inalterado) |
| `POST /auth/forgot-password` com falha de mailer | `500 INTERNAL_ERROR` | `201` genérico, token removido, `warn` no log |
| `POST /auth/reset-password` sem `newPassword` | `500 INTERNAL_ERROR` | `400 VALIDATION_ERROR` |
| `POST /auth/reset-password` com senha curta | `500 INTERNAL_ERROR` | `400 VALIDATION_ERROR` |
| `POST /auth/reset-password` com token inválido | `400 AUTH_INVALID_TOKEN` | `400 AUTH_INVALID_TOKEN` (inalterado) |
| `POST /users/:id/reset-password` com falha de mailer | `500 INTERNAL_ERROR` | `503 EMAIL_SEND_FAILED` |

O formato de erro permanece `ApiErrorResponse`: `statusCode`, `error`, `message`, `path`, `timestamp` e, quando aplicável, `details`. Stack traces continuam fora da resposta.

## 4. Testes

### 4.1 Caracterização HTTP

`apps/backend/src/auth/auth-characterization.integration.spec.ts` foi atualizado de 7 para 13 casos. A aplicação sobe pelo `AppModule`, sem pipe manual, reproduzindo a configuração de produção. Os casos de `500` passaram a exigir `400 VALIDATION_ERROR`.

### 4.2 Testes adicionados

| Arquivo | Casos |
|---|---:|
| `auth/auth-characterization.integration.spec.ts` | 13 casos de contrato HTTP |
| `mailer/mailer.service.spec.ts` | 2 casos: falha de SMTP e falha do modo simulação |
| `users/users.controller.spec.ts` | 2 casos: envio com sucesso e propagação de `EMAIL_SEND_FAILED` |
| `auth/auth.controller.spec.ts` | 6 casos novos: register vazio, login com tipos inválidos, forgot sem e-mail, forgot com falha de mailer, reset sem senha e reset com token inválido |

O `auth.controller.spec.ts` também passou a usar `AppValidationPipe` e a registrar `LocalStrategy`, refletindo o módulo real.

### 4.3 Contagem final

| Pacote | Suítes | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 32 | 274 |
| frontend | 28 arquivos | 126 |
| **Total** | **62** | **415** |

Todos passaram.

## 5. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 415 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

Avisos de build permanecem os mesmos da Fase 0: bundle inicial do frontend acima do orçamento, `@repo/utils` consumido como CommonJS e ausência de `outputs` para tarefas de teste no Turborepo.

## 6. Arquivos alterados

Novos:

- `apps/backend/src/common/pipes/app-validation.pipe.ts`
- `apps/backend/src/auth/dto/forgot-password.dto.ts`
- `apps/backend/src/mailer/mailer.service.spec.ts`
- `apps/backend/src/users/users.controller.spec.ts`
- `docs/refactor/fase-1-validacao.md`

Modificados:

- `apps/backend/src/app.module.ts`
- `apps/backend/src/auth/auth-characterization.integration.spec.ts`
- `apps/backend/src/auth/auth.controller.spec.ts`
- `apps/backend/src/auth/auth.controller.ts`
- `apps/backend/src/auth/dto/login.dto.ts`
- `apps/backend/src/auth/strategies/local.strategy.ts`
- `apps/backend/src/crud-flow.integration.spec.ts`
- `apps/backend/src/mailer/mailer.service.ts`

## 7. O que permanece fora do escopo

- Extração de casos de uso e portas hexagonais: fases seguintes.
- Alteração do CRUD genérico, RBAC, schema SQLite ou frontend.
- Implementação do produto Ticket Cultural, conforme o [ADR-001](../adr/001-escopo-da-refatoracao.md).

## 8. Próxima fase

A Fase 2 deve iniciar a extração incremental de casos de uso, começando por um fluxo por vez, mantendo os testes de caracterização como rede de segurança e repetindo os quatro gates ao final de cada incremento.

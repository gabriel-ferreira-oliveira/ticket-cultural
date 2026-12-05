# Fase 2 — Extração do login para portas hexagonais

Data: 28/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `7f6339d` (Fase 1)  
Repositório: `ticket-cultural`

## 1. Objetivo

Iniciar a migração incremental prevista no [ADR-003](../adr/003-layout-hexagonal-incremental.md), extraindo o fluxo de login para `domain`, `application` e `infrastructure`, sem alterar rotas, status, payloads ou o formato `ApiErrorResponse`. O `AuthService` permanece como fachada temporária para o restante do módulo.

## 2. Estrutura criada

```text
apps/backend/src/auth/
  domain/
    usuario-autenticavel.ts
    errors/
      credenciais-invalidas.error.ts
      usuario-inativo.error.ts
  application/
    ports/
      usuario-credenciais.port.ts
      comparador-senha.port.ts
      gerador-token.port.ts
    use-cases/
      validar-credenciais.use-case.ts
      gerar-token.use-case.ts
  infrastructure/
    adapters/
      typeorm-usuario-credenciais.adapter.ts
      bcrypt-comparador-senha.adapter.ts
      jwt-gerador-token.adapter.ts
    mappers/
      auth-error.mapper.ts
```

- `domain` contém apenas tipos e erros, sem NestJS, TypeORM ou Express.
- `application` contém os casos de uso e as portas; não conhece adapters concretos.
- `infrastructure` implementa as portas com `UsersService`, `bcrypt` e `JwtService`, e traduz erros de domínio para `BusinessException`.
- `AuthModule` atua como composition root, ligando portas, adapters e casos de uso.

## 3. Fluxo após a extração

```text
POST /auth/login
  LocalAuthGuard -> LocalStrategy.validate
    AuthService.validateUser (fachada)
      ValidarCredenciais.executar
        UsuarioCredenciaisPort -> TypeOrmUsuarioCredenciaisAdapter -> UsersService.findByEmailWithPassword
        ComparadorSenhaPort -> BcryptComparadorSenhaAdapter -> bcrypt.compare
  AuthController.login
    AuthService.login (fachada)
      GerarToken.executar
        GeradorTokenPort -> JwtGeradorTokenAdapter -> JwtService.signAsync
```

A ordem das verificações foi preservada: usuário inexistente, senha incorreta e, por último, conta inativa. O adapter TypeORM reutiliza `UsersService.findByEmailWithPassword`, mantendo `email.trim()`, o `addSelect('user.senha')`, o filtro de soft delete e o carregamento de perfis.

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| Credenciais válidas | `201` + `access_token` com payload `{ email, sub, nome }` e expiração de 60 min |
| Credenciais erradas | `400 AUTH_INVALID_CREDENTIALS` |
| Usuário inativo com senha correta | `400 AUTH_USER_INACTIVE` |
| Corpo ausente | `401 UNAUTHORIZED` |
| Tipos inválidos | `400 VALIDATION_ERROR` com `details` por campo |

O formato de erro continua sendo `ApiErrorResponse`; nenhum stack trace é exposto. Os erros de domínio não vazam para a borda HTTP: a fachada os converte via `mapearErroDeAutenticacao`, e erros inesperados seguem inalterados.

## 5. Testes

Novos testes unitários, sem HTTP:

| Arquivo | Casos |
|---|---:|
| `application/use-cases/validar-credenciais.use-case.spec.ts` | 5 |
| `application/use-cases/gerar-token.use-case.spec.ts` | 1 |
| `infrastructure/adapters/typeorm-usuario-credenciais.adapter.spec.ts` | 2 |
| `infrastructure/adapters/bcrypt-comparador-senha.adapter.spec.ts` | 2 |
| `infrastructure/adapters/jwt-gerador-token.adapter.spec.ts` | 1 |
| `infrastructure/mappers/auth-error.mapper.spec.ts` | 3 |

O `auth.service.spec.ts` foi reescrito para verificar a delegação da fachada e o mapeamento dos erros de domínio. Os testes de caracterização HTTP (`auth-characterization.integration.spec.ts`) e o `auth.controller.spec.ts` permaneceram sem alteração de expectativas.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 38 | 288 |
| frontend | 28 | 126 |
| **Total** | **68** | **429** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 429 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

Os avisos de build são os mesmos das fases anteriores: orçamento do bundle inicial do frontend, `@repo/utils` consumido como CommonJS e ausência de `outputs` para testes no Turborepo.

## 7. Arquivos alterados

Novos:

- `apps/backend/src/auth/domain/usuario-autenticavel.ts`
- `apps/backend/src/auth/domain/errors/credenciais-invalidas.error.ts`
- `apps/backend/src/auth/domain/errors/usuario-inativo.error.ts`
- `apps/backend/src/auth/application/ports/{usuario-credenciais,comparador-senha,gerador-token}.port.ts`
- `apps/backend/src/auth/application/use-cases/{validar-credenciais,gerar-token}.use-case.ts`
- `apps/backend/src/auth/infrastructure/adapters/{typeorm-usuario-credenciais,bcrypt-comparador-senha,jwt-gerador-token}.adapter.ts`
- `apps/backend/src/auth/infrastructure/mappers/auth-error.mapper.ts`
- Specs correspondentes em `application/` e `infrastructure/`
- `docs/refactor/fase-2-login.md`

Modificados:

- `apps/backend/src/auth/auth.service.ts`
- `apps/backend/src/auth/auth.service.spec.ts`
- `apps/backend/src/auth/auth.module.ts`
- `apps/backend/src/auth/auth.controller.ts`
- `apps/backend/src/auth/strategies/local.strategy.ts`

## 8. O que permanece fora do escopo

- Demais fluxos de autenticação (`register`, `forgot-password`, `reset-password`, `me/roles`).
- CRUD genérico, RBAC, schema SQLite e frontend.
- Regras de negócio e decisões de produto do Ticket Cultural.

## 9. Próximos passos

Migrar um fluxo por vez, mantendo a caracterização HTTP como rede de segurança. Candidatos naturais são `forgot-password`/`reset-password` (porta de mailer e tokens) e o CRUD genérico como adapter, conforme o [ADR-005](../adr/005-crud-generico-como-adapter.md). Cada incremento deve repetir os quatro gates antes do commit.

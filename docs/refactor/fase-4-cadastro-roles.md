# Fase 4 — Extração do cadastro e da consulta de roles para portas hexagonais

Data: 28/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `c42e72f` (Fase 3)  
Repositório: `ticket-cultural`

## 1. Objetivo

Extrair `POST /auth/register` e `GET /auth/me/roles` para `domain`, `application` e `infrastructure`, conforme o [ADR-003](../adr/003-layout-hexagonal-incremental.md), sem alterar rotas, status, payloads ou o formato `ApiErrorResponse`.

`UsersService.registerSelf` e `PermissionsService.getEffectiveRoles` permanecem como implementações de infraestrutura nesta fatia. Os adapters apenas delegam para preservar normalização de e-mail/nome, hash bcrypt com custo 10, transação, checagem de duplicidade incluindo soft-deleted, criação inativa sem perfis, cache e regras de roles efetivas. O `AuthService` continua como fachada temporária.

## 2. Estrutura criada

```text
apps/backend/src/auth/
  domain/
    usuario-cadastro.ts
  application/
    ports/
      cadastro-usuario.port.ts
      permissoes-usuario.port.ts
    use-cases/
      cadastrar-usuario.use-case.ts
      consultar-roles-usuario.use-case.ts
  infrastructure/
    adapters/
      typeorm-cadastro-usuario.adapter.ts
      permissions-service-usuario.adapter.ts
```

- `domain` contém apenas os tipos `NovoUsuario` e `UsuarioCadastrado`, sem dependências de framework.
- `application` delega o cadastro à porta e converte o `ReadonlySet` de roles em array ordenado.
- `infrastructure` adapta `UsersService.registerSelf` e `PermissionsService.getEffectiveRoles`.
- `AuthModule` segue como composition root, ligando portas, adapters e casos de uso.

## 3. Fluxo após a extração

```text
POST /auth/register
  AuthController.register
    AuthService.registrar (fachada)
      CadastrarUsuario.executar
        CadastroUsuarioPort -> TypeOrmCadastroUsuarioAdapter -> UsersService.registerSelf

GET /auth/me/roles
  AuthController.getMyRoles
    AuthService.obterRoles (fachada)
      ConsultarRolesUsuario.executar
        PermissoesUsuarioPort -> PermissionsServiceUsuarioAdapter -> PermissionsService.getEffectiveRoles
        Array.from(roles).sort()
```

O controller deixou de depender diretamente de `UsersService` e `PermissionsService`. A ordenação das roles, que antes era montada na borda HTTP, passou para o caso de uso `ConsultarRolesUsuario`, preservando a resposta ordenada.

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| `register` com dados válidos | `201 { id, email, nome, ativo: false }` |
| `register` com e-mail já cadastrado | `400 AUTH_EMAIL_EXISTS` |
| `register` com dados inválidos | `400 VALIDATION_ERROR`, sem delegar ao caso de uso |
| `register` com e-mail em maiúsculas/espaços | Normalização feita por `UsersService.registerSelf` antes da checagem e da persistência |
| `register` com e-mail de usuário soft-deleted | `400 AUTH_EMAIL_EXISTS` (checagem com `withDeleted`) |
| `me/roles` sem token | `401` |
| `me/roles` com token | `200 { roles: string[] }` ordenado |
| `me/roles` para usuário inativo, removido ou sem perfis | `200 { roles: [] }` |

O cadastro continua criando usuário inativo, sem perfis e com `ultimoUsuarioId: null`. O hash da senha continua sendo gerado com bcrypt custo 10 dentro da transação. Nenhuma regra de produto do Ticket Cultural foi alterada.

## 5. Testes

Novos testes unitários:

| Arquivo | Casos |
|---|---:|
| `application/use-cases/cadastrar-usuario.use-case.spec.ts` | 2 |
| `application/use-cases/consultar-roles-usuario.use-case.spec.ts` | 3 |
| `infrastructure/adapters/typeorm-cadastro-usuario.adapter.spec.ts` | 2 |
| `infrastructure/adapters/permissions-service-usuario.adapter.spec.ts` | 2 |

O `auth.service.spec.ts` ganhou quatro casos para `registrar` e `obterRoles` (delegação e propagação de erros). O `auth.controller.spec.ts` passou a mockar apenas `AuthService`, verificando a delegação de `register` e `me/roles` e mantendo os casos de validação e recuperação de senha. A caracterização HTTP ganhou um caso de cadastro duplicado retornando `400 AUTH_EMAIL_EXISTS`.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 48 | 331 |
| frontend | 28 | 126 |
| **Total** | **78** | **472** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 472 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

Os avisos de build são os mesmos das fases anteriores: orçamento do bundle inicial do frontend, `@repo/utils` consumido como CommonJS e ausência de `outputs` para testes no Turborepo.

## 7. Arquivos alterados

Novos:

- `apps/backend/src/auth/domain/usuario-cadastro.ts`
- `apps/backend/src/auth/application/ports/{cadastro-usuario,permissoes-usuario}.port.ts`
- `apps/backend/src/auth/application/use-cases/{cadastrar-usuario,consultar-roles-usuario}.use-case.ts`
- `apps/backend/src/auth/infrastructure/adapters/{typeorm-cadastro-usuario,permissions-service-usuario}.adapter.ts`
- Specs correspondentes em `application/use-cases/` e `infrastructure/adapters/`
- `docs/refactor/fase-4-cadastro-roles.md`

Modificados:

- `apps/backend/src/auth/auth.service.ts`
- `apps/backend/src/auth/auth.service.spec.ts`
- `apps/backend/src/auth/auth.module.ts`
- `apps/backend/src/auth/auth.controller.ts`
- `apps/backend/src/auth/auth.controller.spec.ts`
- `apps/backend/src/auth/auth-characterization.integration.spec.ts`

## 8. O que permanece fora do escopo

- Fluxo administrativo `POST /users/:id/reset-password`, que continua usando `UsersService` + `RecoveryService` + `MailerService`.
- Aposentadoria da fachada `AuthService`, que ainda concentra os métodos usados pelo controller e pela `LocalStrategy`.
- CRUD genérico, RBAC, schema SQLite e frontend.
- Regras de negócio e decisões de produto do Ticket Cultural.

> Nota: o fluxo administrativo foi migrado na [Fase 5](./fase-5-reset-administrativo.md).

## 9. Próximos passos

Migrar um fluxo por vez, mantendo a caracterização HTTP como rede de segurança. O candidato natural é o fluxo administrativo de reset de senha, reutilizando as portas já criadas. Cada incremento deve repetir os quatro gates antes do commit.

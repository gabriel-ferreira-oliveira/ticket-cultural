# Fase 7 — RBAC: `RolesGuard` dependente da porta de permissões

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `3ae6815` (Fase 6)  
Repositório: `ticket-cultural`

## 1. Objetivo

Iniciar a fronteira RBAC fazendo o `RolesGuard` depender da porta de aplicação `PermissoesUsuarioPort`, já criada na Fase 4, em vez do `PermissionsService` concreto. Nenhuma regra de autorização, cache, role ou caso de uso do Ticket Cultural foi alterado.

## 2. Composição

O provider da porta foi movido para o `PermissionsModule`, que já é `@Global()`:

```text
PermissionsModule (@Global)
  providers:
    PermissionsService
    PERMISSOES_USUARIO_PORT -> PermissionsServiceUsuarioAdapter
  exports:
    PermissionsService
    PERMISSOES_USUARIO_PORT
```

O `AuthModule` deixou de registrar o adapter da porta, evitando dois providers para o mesmo token. O `ConsultarRolesUsuario` continua resolvendo a porta pelo módulo global.

A escolha do `PermissionsModule` como composition root do RBAC é necessária porque guards aplicados via `@UseGuards` são instanciados no contexto do módulo do controller, não no `AuthModule`.

## 3. Fluxo após a extração

```text
@Operation('<recurso>:<acao>')
  RolesGuard
    PermissoesUsuarioPort -> PermissionsServiceUsuarioAdapter
      PermissionsService.getEffectiveRoles
```

O `RolesGuard` conhece apenas o contrato `obterRolesEfetivas(usuarioId)`. O adapter continua delegando para o `PermissionsService`, preservando cache de 5 minutos, catálogo de roles, filtro de perfis/ações ativos e tratamento de usuário inativo ou removido.

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| Handler sem `@Operation` | `403 ForbiddenException('Acesso negado')` |
| Sem usuário autenticado | `401 UnauthorizedException('Usuário não autenticado')` |
| Usuário sem a role exigida | `403` com `Acesso negado: requer a role "<role>"` |
| Usuário com a role exigida | `true` |
| Usuário inativo, removido ou sem perfis | Continua sem roles efetivas, via `PermissionsService` |

Nenhuma rota, status, payload ou regra de negócio foi alterada.

## 5. Testes

- `roles.guard.spec.ts` passou a mockar `obterRolesEfetivas` e verifica a delegação com o id do usuário.
- `create-crud-controller.spec.ts` passou a fornecer `PERMISSOES_USUARIO_PORT` no lugar de `PermissionsService`.
- A integração `crud-flow.integration.spec.ts` e a caracterização de autenticação seguem cobrindo o comportamento HTTP real dos guards.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 50 | 329 |
| frontend | 28 | 126 |
| **Total** | **80** | **470** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 470 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

Os avisos de build são os mesmos das fases anteriores: orçamento do bundle inicial do frontend, `@repo/utils` consumido como CommonJS e ausência de `outputs` para testes no Turborepo.

## 7. Arquivos alterados

- `apps/backend/src/auth/permissions/permissions.module.ts`
- `apps/backend/src/auth/auth.module.ts`
- `apps/backend/src/auth/guards/roles.guard.ts`
- `apps/backend/src/auth/guards/roles.guard.spec.ts`
- `apps/backend/src/common/crud/create-crud-controller.spec.ts`
- `docs/refactor/fase-7-rbac-guard-port.md`

## 8. O que permanece fora do escopo

- Migração dos casos de uso genéricos de CRUD (`CrudService`, hooks, DTOs, controllers gerados).
- Modelo de RBAC, catálogo de roles e cache de permissões.
- Schema SQLite, frontend e decisões de produto do Ticket Cultural.

## 9. Próximos passos

Com o guard dependendo da porta, o próximo incremento pode extrair o fluxo customizado `PATCH /users/:id/activate` para um caso de uso, seguindo o padrão das Fases 4 e 5, ou iniciar uma fatia de leitura do CRUD genérico. Cada incremento deve manter a caracterização HTTP e repetir os quatro gates antes do commit.

> Nota: a ativação de usuário foi migrada na [Fase 8](./fase-8-ativacao-usuario.md).

# Fase 10 — Extração do disparo de sincronização de roles

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `044745d` (Fase 9)  
Repositório: `ticket-cultural`

## 1. Objetivo

Extrair `POST /roles/sync` para `application` e `infrastructure`, fazendo o controller depender de um caso de uso em vez do `RolesSyncService` concreto. O algoritmo de sincronização permanece no `RolesSyncService` nesta fatia; o adapter apenas delega.

## 2. Estrutura criada

```text
apps/backend/src/perfis/
  domain/
    resultado-sincronizacao-roles.ts
  application/
    ports/
      sincronizacao-roles.port.ts
    use-cases/
      sincronizar-catalogo-roles.use-case.ts
  infrastructure/
    adapters/
      roles-sync-service.adapter.ts
```

- `domain` define `ResultadoSincronizacaoRoles`, sem dependências de framework.
- `application` expõe `SincronizacaoRolesPort` e o caso de uso `SincronizarCatalogoRoles`.
- `infrastructure` adapta `RolesSyncService.sync()` à porta.
- `PerfisModule` liga a porta, o adapter e o caso de uso.

## 3. Fluxo após a extração

```text
POST /roles/sync
  RolesCatalogController.syncRoles
    SincronizarCatalogoRoles.executar
      SincronizacaoRolesPort -> RolesSyncServiceAdapter -> RolesSyncService.sync
```

O `RolesCatalogController` agora depende apenas de `ConsultarCatalogoRoles` e `SincronizarCatalogoRoles`. O `SeedService`, que é infraestrutura de banco, continua usando `RolesSyncService` diretamente.

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| `POST /roles/sync` com `perfis:sync` | `200 { addedActions, removedActions, totalActiveActions }` |
| Sem token | `401` |
| Sem a role `perfis:sync` | `403` |
| Falha na transação | Erro original propagado |

A transação, os soft deletes, a vinculação ao perfil Administrador, a invalidação do cache e os logs do `RolesSyncService` não foram alterados.

## 5. Testes

Novos testes unitários:

| Arquivo | Casos |
|---|---:|
| `perfis/application/use-cases/sincronizar-catalogo-roles.use-case.spec.ts` | 2 |
| `perfis/infrastructure/adapters/roles-sync-service.adapter.spec.ts` | 2 |

O `roles-catalog.controller.spec.ts` passou a mockar o caso de uso, mantendo a verificação dos guards e da delegação. A integração `crud-flow.integration.spec.ts` continua exercitando `POST /roles/sync` com o banco real.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 56 | 346 |
| frontend | 28 | 126 |
| **Total** | **86** | **487** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 487 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

Os avisos de build são os mesmos das fases anteriores: orçamento do bundle inicial do frontend, `@repo/utils` consumido como CommonJS e ausência de `outputs` para testes no Turborepo.

## 7. Arquivos alterados

Novos:

- `apps/backend/src/perfis/domain/resultado-sincronizacao-roles.ts`
- `apps/backend/src/perfis/application/ports/sincronizacao-roles.port.ts`
- `apps/backend/src/perfis/application/use-cases/sincronizar-catalogo-roles.use-case.ts`
- `apps/backend/src/perfis/infrastructure/adapters/roles-sync-service.adapter.ts`
- Specs correspondentes
- `docs/refactor/fase-10-sincronizacao-roles.md`

Modificados:

- `apps/backend/src/perfis/roles-catalog.controller.ts`
- `apps/backend/src/perfis/roles-catalog.controller.spec.ts`
- `apps/backend/src/perfis/perfis.module.ts`
- `docs/refactor/fase-9-catalogo-roles.md` (nota de continuidade)

## 8. O que permanece fora do escopo

- Mover o algoritmo de sincronização do `RolesSyncService` para `application` com portas de transação/repositórios.
- Migração dos casos de uso genéricos de CRUD (`CrudService`, hooks, DTOs, controllers gerados).
- Schema SQLite, frontend e decisões de produto do Ticket Cultural.

## 9. Próximos passos

O próximo incremento pode mover o algoritmo de sincronização para `application` com portas de repositório/transação, ou iniciar a leitura do CRUD genérico. Cada incremento deve manter a caracterização HTTP e repetir os quatro gates antes do commit.

> Nota: o algoritmo foi movido para `application` na [Fase 17](./fase-17-sincronizacao-roles-application.md).

> Nota: a porta do controller genérico de CRUD foi criada na [Fase 11](./fase-11-porta-controller-crud.md).

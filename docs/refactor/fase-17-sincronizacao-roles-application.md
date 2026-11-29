# Fase 17 — Mover o algoritmo de sincronização de roles para `application`

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `03bb81e` (Fase 16)  
Repositório: `ticket-cultural`

## 1. Objetivo

Mover o algoritmo de `RolesSyncService.sync()` para o caso de uso `SincronizarCatalogoRoles`, usando portas de transação/repositório, cache e log. O `RolesSyncService` e o adapter de delegação foram removidos.

## 2. Estrutura criada

```text
apps/backend/src/perfis/
  domain/
    sincronizacao-roles.ts
  application/
    ports/
      sincronizacao-roles-repositorio.port.ts
      sincronizacao-roles-transacao.port.ts
      cache-permissoes.port.ts
      registrador-sincronizacao.port.ts
    use-cases/
      sincronizar-catalogo-roles.use-case.ts
  infrastructure/
    adapters/
      typeorm-sincronizacao-roles.adapter.ts
      permissions-service-cache.adapter.ts
      nest-registrador-sincronizacao.adapter.ts
```

- `domain` define `AcaoSincronizacao`, `FuncionalidadeSincronizacao` e `PerfilSincronizacao`.
- `application` contém o algoritmo e as portas.
- `infrastructure` implementa a transação TypeORM, o cache do `PermissionsService` e o log via `Logger`.
- `PerfisModule` liga tudo e exporta `SincronizarCatalogoRoles`.
- `SeedService` passou a usar o caso de uso diretamente.

## 3. Fluxo após a extração

```text
POST /roles/sync
  RolesCatalogController.syncRoles
    SincronizarCatalogoRoles.executar
      SincronizacaoRolesTransacaoPort -> TypeOrmSincronizacaoRolesAdapter
      SincronizacaoRolesRepositorioPort -> repositórios TypeORM
      CachePermissoesPort -> PermissionsServiceCacheAdapter
      RegistradorSincronizacaoPort -> NestRegistradorSincronizacaoAdapter
```

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| `POST /roles/sync` | `200 { addedActions, removedActions, totalActiveActions }` |
| Ações fora do catálogo | Soft-delete |
| Funcionalidades sem ações ativas | Soft-delete |
| Funcionalidades/ações faltantes | Criadas |
| Perfil Administrador | Criado/atualizado com todas as ações ativas |
| Cache | Invalidado apenas quando há mudança |
| Logs | Mesmas mensagens e mesmo contexto `RolesSyncService` |
| Sem token / sem `perfis:sync` | `401` / `403` |

O algoritmo, a ordem das operações e a transação são os mesmos da implementação anterior. O `SeedService` continua criando o usuário admin após a sincronização.

## 5. Testes

| Arquivo | Casos |
|---|---:|
| `sincronizar-catalogo-roles.use-case.spec.ts` | 4 |
| `seed.service.spec.ts` | Mantido, agora usando o caso de uso com o adapter real |

A integração `crud-flow.integration.spec.ts` continua exercitando `POST /roles/sync` com o banco real.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 60 | 364 |
| frontend | 28 | 126 |
| **Total** | **90** | **505** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 505 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

## 7. Arquivos alterados

Novos:

- `apps/backend/src/perfis/domain/sincronizacao-roles.ts`
- `apps/backend/src/perfis/application/ports/sincronizacao-roles-repositorio.port.ts`
- `apps/backend/src/perfis/application/ports/sincronizacao-roles-transacao.port.ts`
- `apps/backend/src/perfis/application/ports/cache-permissoes.port.ts`
- `apps/backend/src/perfis/application/ports/registrador-sincronizacao.port.ts`
- `apps/backend/src/perfis/infrastructure/adapters/typeorm-sincronizacao-roles.adapter.ts`
- `apps/backend/src/perfis/infrastructure/adapters/permissions-service-cache.adapter.ts`
- `apps/backend/src/perfis/infrastructure/adapters/nest-registrador-sincronizacao.adapter.ts`
- `docs/refactor/fase-17-sincronizacao-roles-application.md`

Removidos:

- `apps/backend/src/perfis/roles-sync.service.ts`
- `apps/backend/src/perfis/application/ports/sincronizacao-roles.port.ts`
- `apps/backend/src/perfis/infrastructure/adapters/roles-sync-service.adapter.ts`
- Spec do adapter removido

Modificados:

- `apps/backend/src/perfis/application/use-cases/sincronizar-catalogo-roles.use-case.ts`
- Spec do caso de uso
- `apps/backend/src/perfis/perfis.module.ts`
- `apps/backend/src/database/seed/seed.service.ts`
- `apps/backend/src/database/seed/seed.service.spec.ts`
- `docs/refactor/fase-10-sincronizacao-roles.md` (nota)
- `docs/refactor/progresso-hexagonal.md`

## 8. O que permanece fora do escopo

- Escrita do CRUD genérico (`create`/`update`/`remove`) e seus hooks.
- Limpeza final de arquivos e documentação.

## 9. Próximos passos

A Fase 18 pode decidir a fronteira final da escrita do CRUD (adapter de infraestrutura versus migração dos hooks) e fazer a consolidação. O balanço atualizado está em [progresso-hexagonal.md](./progresso-hexagonal.md).

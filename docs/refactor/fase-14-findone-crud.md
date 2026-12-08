# Fase 14 — Mover `findOne` para o `ConsultarCrud`

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `aa8decb` (Fase 13)  
Repositório: `ticket-cultural`

## 1. Objetivo

Mover a lógica de consulta por ID (`findOne`) do `CrudService` para o caso de uso `ConsultarCrud`, usando portas de repositório, permissões e máscara. `findAll` e os metadados continuam delegados ao serviço nesta fatia.

## 2. Estrutura criada

```text
apps/backend/src/common/crud/
  application/
    ports/
      crud-registro-leitura.port.ts
      crud-permissoes.port.ts
      mascara-crud.port.ts
  infrastructure/
    adapters/
      typeorm-crud-registro-leitura.adapter.ts
      permissions-service-crud.adapter.ts
```

- `CrudRegistroLeituraPort` expõe `buscarPorId(id)`.
- `CrudPermissoesPort` expõe `obterRoles(usuarioId)`.
- `MascaraCrudPort` expõe `apply(entidade, roles)`.
- `TypeOrmCrudRegistroLeituraAdapter` usa `TransactionRunner.runExclusive` e o `EntityManager` para buscar a entidade com as relações do config.
- `PermissionsServiceCrudAdapter` delega ao `PermissionsService`.
- `CrudModule` fornece `MASCARA_CRUD_PORT` (via `MaskService`) e `CRUD_PERMISSOES_PORT`.

## 3. Fluxo após a extração

```text
GET /<recurso>/:id
  CrudControllerBase.findOne
    ConsultarCrud.findOne
      CrudPermissoesPort.obterRoles
      CrudRegistroLeituraPort.buscarPorId
      valida existência/soft-delete -> 404 RESOURCE_NOT_FOUND
      MascaraCrudPort.apply
```

`ConsultarCrud` continua implementando `CrudLeituraPort`; `findAll`, `getMeta`, `getFilterMeta` e `getFormMeta` delegam ao `CrudService` nesta fase.

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| Registro existente | `200` com a entidade mascarada conforme as roles do usuário |
| Registro inexistente | `404 RESOURCE_NOT_FOUND` com a mesma mensagem |
| Registro soft-deleted | `404 RESOURCE_NOT_FOUND` |
| Usuário sem token | Roles vazias; sem chamada ao `PermissionsService` |
| Erro de banco | Propagado sem alteração |

A busca usa `runExclusive` e as mesmas relações do `CrudConfig`. O mascaramento é o mesmo `MaskService.apply`.

**Observação:** `afterFindHooks` não são executados neste caminho. Nenhum service de produção registra hooks de leitura; os testes do `CrudService` continuam cobrindo esse recurso no serviço legado.

## 5. Testes

| Arquivo | Casos |
|---|---:|
| `consultar-crud.use-case.spec.ts` | 6 |
| `typeorm-crud-registro-leitura.adapter.spec.ts` | 3 |
| `permissions-service-crud.adapter.spec.ts` | 2 |

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 60 | 360 |
| frontend | 28 | 126 |
| **Total** | **90** | **501** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 501 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

## 7. Arquivos alterados

Novos:

- `apps/backend/src/common/crud/application/ports/crud-registro-leitura.port.ts`
- `apps/backend/src/common/crud/application/ports/crud-permissoes.port.ts`
- `apps/backend/src/common/crud/application/ports/mascara-crud.port.ts`
- `apps/backend/src/common/crud/infrastructure/adapters/typeorm-crud-registro-leitura.adapter.ts`
- `apps/backend/src/common/crud/infrastructure/adapters/permissions-service-crud.adapter.ts`
- Specs correspondentes
- `docs/refactor/fase-14-findone-crud.md`

Modificados:

- `apps/backend/src/common/crud/application/use-cases/consultar-crud.use-case.ts`
- `apps/backend/src/common/crud/application/use-cases/consultar-crud.use-case.spec.ts`
- `apps/backend/src/common/crud/crud.module.ts`
- `apps/backend/src/users/users.module.ts`
- `apps/backend/src/perfis/perfis.module.ts`
- `apps/backend/src/categorias/categorias.module.ts`
- `apps/backend/src/filmes/filmes.module.ts`
- `docs/refactor/fase-13-escrita-crud.md` (nota)
- `docs/refactor/progresso-hexagonal.md`

## 8. O que permanece fora do escopo

- Mover `findAll` e metadados para o caso de uso.
- Query builder, filtros, paginação, ordenação e mascaramento de listas.
- Escrita (`create`/`update`/`remove`) com portas de repositório/transação.
- Hooks de leitura, escrita e sincronização de relações.
- Algoritmo do `RolesSyncService`.

## 9. Próximos passos

A Fase 15 pode mover `findAll`/metadados e a escrita para portas de repositório, e a Fase 16 faz a consolidação. O balanço atualizado está em [progresso-hexagonal.md](./progresso-hexagonal.md).

> Nota: o `findAll` foi movido para o caso de uso na [Fase 15](./fase-15-findall-crud.md).

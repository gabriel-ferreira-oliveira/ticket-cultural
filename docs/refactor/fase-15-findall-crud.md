# Fase 15 — Mover `findAll` para o `ConsultarCrud`

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `1bf056c` (Fase 14)  
Repositório: `ticket-cultural`

## 1. Objetivo

Mover a listagem paginada (`findAll`) do `CrudService` para o `ConsultarCrud`. O parsing de query, a máscara e a composição da página ficam no caso de uso; a montagem do `QueryBuilder` fica em um adapter TypeORM.

Os metadados (`getMeta`, `getFilterMeta`, `getFormMeta`) e a escrita continuam delegados nesta fatia.

## 2. Estrutura criada

```text
apps/backend/src/common/crud/
  application/
    ports/
      crud-lista-config.ts
      crud-lista-leitura.port.ts
  infrastructure/
    adapters/
      typeorm-crud-lista-leitura.adapter.ts
```

- `CrudListaConfig` expõe `entity`, `sortable` e `filters`, o subconjunto do `CrudConfig` usado pelo parsing.
- `CrudListaLeituraPort` recebe um `ParsedQuery` e devolve `{ items, total }`.
- `TypeOrmCrudListaLeituraAdapter` executa `runExclusive`, monta joins de relações, aplica `applyToQueryBuilder` e executa `getManyAndCount`.
- `MascaraCrudPort` ganhou `applyMany`.
- `parseCrudQuery` passou a aceitar `CrudQueryConfig` (apenas `sortable`/`filters`), sem alterar a lógica.

## 3. Fluxo após a extração

```text
GET /<recurso>
  CrudControllerBase.findAll
    ConsultarCrud.findAll
      CrudPermissoesPort.obterRoles
      parseCrudQuery(rawQuery, config, roles, maskedFields)
      CrudListaLeituraPort.listar(parsed)
      MascaraCrudPort.applyMany(items, roles)
      monta { items, total, page, limit }
```

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| Paginação | `page`/`limit` com os mesmos defaults e limites |
| Ordenação | `sort` validado contra `sortable` |
| Filtros | Operadores, tipos, relações e campos mascarados iguais |
| Soft-delete | `deletedAt IS NULL` no QueryBuilder |
| Relações | Os mesmos `leftJoinAndSelect` por caminho |
| Máscara | `MaskService.applyMany` com as roles do usuário |
| Validação | `400 QUERY_PARAM_INVALID` para parâmetros inválidos |

**Observação:** `afterFindHooks` não são executados neste caminho. Nenhum service de produção registra hooks de leitura; os testes do `CrudService` continuam cobrindo esse recurso no serviço legado.

## 5. Testes

| Arquivo | Casos |
|---|---:|
| `consultar-crud.use-case.spec.ts` | 8 |
| `typeorm-crud-lista-leitura.adapter.spec.ts` | 2 |

O caso de uso ganhou casos de listagem com/sem usuário, roles, parsing, máscara e paginação.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 61 | 364 |
| frontend | 28 | 126 |
| **Total** | **91** | **505** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 505 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

## 7. Arquivos alterados

Novos:

- `apps/backend/src/common/crud/application/ports/crud-lista-config.ts`
- `apps/backend/src/common/crud/application/ports/crud-lista-leitura.port.ts`
- `apps/backend/src/common/crud/infrastructure/adapters/typeorm-crud-lista-leitura.adapter.ts`
- Spec do adapter
- `docs/refactor/fase-15-findall-crud.md`

Modificados:

- `apps/backend/src/common/crud/application/use-cases/consultar-crud.use-case.ts`
- `apps/backend/src/common/crud/application/use-cases/consultar-crud.use-case.spec.ts`
- `apps/backend/src/common/crud/application/ports/mascara-crud.port.ts`
- `apps/backend/src/common/crud/crud-query.ts`
- `apps/backend/src/users/users.module.ts`
- `apps/backend/src/perfis/perfis.module.ts`
- `apps/backend/src/categorias/categorias.module.ts`
- `apps/backend/src/filmes/filmes.module.ts`
- `docs/refactor/fase-14-findone-crud.md` (nota)
- `docs/refactor/progresso-hexagonal.md`

## 8. O que permanece fora do escopo

- Metadados (`getMeta`, `getFilterMeta`, `getFormMeta`).
- Escrita (`create`/`update`/`remove`) com portas de repositório/transação.
- Hooks de leitura/escrita, validação e sincronização de relações.
- Algoritmo do `RolesSyncService`.

## 9. Próximos passos

A Fase 16 pode mover metadados e escrita; a Fase 17 faz a consolidação. O balanço atualizado está em [progresso-hexagonal.md](./progresso-hexagonal.md).

> Nota: os metadados foram movidos para o caso de uso na [Fase 16](./fase-16-metadados-crud.md).

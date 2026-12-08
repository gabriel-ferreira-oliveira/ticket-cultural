# Fase 16 — Mover metadados para o `ConsultarCrud`

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `30464e8` (Fase 15)  
Repositório: `ticket-cultural`

## 1. Objetivo

Mover `getMeta`, `getFilterMeta` e `getFormMeta` do `CrudService` para o `ConsultarCrud`. Com isso, o caso de uso passa a executar toda a leitura do CRUD sem depender do serviço concreto.

A escrita (`create`/`update`/`remove`) continua na costura `ExecutarEscritaCrud` → `CrudService`.

## 2. Estrutura e mudanças

- `CrudLeituraConfig<E>` reúne `resource`, `entity`, `createDto`, `updateDto`, `sortable` e `filters` — o subconjunto do `CrudConfig` usado na leitura.
- `ConsultarCrud` agora usa:
  - `DtoMetadataExplorer` para os formulários;
  - `buildSearchFilterConfig` para filtros;
  - `getEntityStatusMeta` para o campo de status;
  - `getMaskedFields` para filtrar campos sensíveis.
- `CrudFilterConfig` substitui o genérico `CrudConfig` em `buildSearchFilterConfig` e `SmartFilterMetadataService`, usando apenas `resource` e `filters`.
- `parseCrudQuery` já usava `CrudQueryConfig` desde a Fase 15.
- O `ConsultarCrud` não recebe mais o `CrudService`; suas dependências são apenas portas e config.

## 3. Fluxo após a extração

```text
GET /<recurso>/meta
  CrudControllerBase.getMeta
    ConsultarCrud.getMeta
      CrudPermissoesPort.obterRoles
      buildSearchFilterConfig
      DtoMetadataExplorer.exploreFormSchema (create/update)
      getEntityStatusMeta

GET /<recurso>/meta/filters
  ConsultarCrud.getFilterMeta
    roles + buildSearchFilterConfig

GET /<recurso>/meta/form
  ConsultarCrud.getFormMeta
    roles + DtoMetadataExplorer (create/update)
```

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| `GET /meta` | `resource`, `filters`, `createForm`, `updateForm` e `statusField` quando existir |
| `GET /meta/filters` | Configuração de filtros filtrada por roles e campos mascarados |
| `GET /meta/form` | Schemas `create`/`update` com os mesmos metadados |
| Sem token | Roles vazias; mesmos filtros/forms públicos |
| Erros | Propagados sem alteração |

A lógica de reflexão, roles, mascaramento e status é a mesma; apenas passou a ser orquestrada pelo caso de uso.

## 5. Testes

O `consultar-crud.use-case.spec.ts` passou a validar `getFilterMeta`, `getFormMeta` e `getMeta` com o `DtoMetadataExplorer` real, além de `findAll`/`findOne`.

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

- `apps/backend/src/common/crud/application/ports/crud-leitura-config.ts`
- `docs/refactor/fase-16-metadados-crud.md`

Removidos:

- `apps/backend/src/common/crud/application/ports/crud-lista-config.ts`

Modificados:

- `apps/backend/src/common/crud/application/use-cases/consultar-crud.use-case.ts`
- `apps/backend/src/common/crud/application/use-cases/consultar-crud.use-case.spec.ts`
- `apps/backend/src/common/crud/metadata/smart-filter-metadata.service.ts`
- `apps/backend/src/users/users.module.ts`
- `apps/backend/src/perfis/perfis.module.ts`
- `apps/backend/src/categorias/categorias.module.ts`
- `apps/backend/src/filmes/filmes.module.ts`
- `docs/refactor/fase-15-findall-crud.md` (nota)
- `docs/refactor/progresso-hexagonal.md`

## 8. O que permanece fora do escopo

- Escrita (`create`/`update`/`remove`) com portas de repositório/transação.
- Hooks, validadores e sincronização de relações.
- Concorrência otimista e soft-delete na escrita.
- Algoritmo do `RolesSyncService`.

## 9. Próximos passos

A Fase 17 pode mover a escrita para portas de repositório/transação; a Fase 18 faz a consolidação. O balanço atualizado está em [progresso-hexagonal.md](./progresso-hexagonal.md).

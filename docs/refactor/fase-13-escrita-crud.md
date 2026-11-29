# Fase 13 — Costura de escrita no CRUD genérico

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `df29e9c` (Fase 12)  
Repositório: `ticket-cultural`

## 1. Objetivo

Criar a costura de escrita do CRUD genérico com o caso de uso `ExecutarEscritaCrud`. O controller passa a chamar o caso de uso para `create`, `update` e `remove`; a implementação continua no `CrudService`, que agora é acessado por trás da porta `CrudEscritaPort`.

Com isso, os quatro controllers de CRUD (`users`, `perfis`, `categorias` e `filmes`) dependem apenas de casos de uso para leitura e escrita, sem referência direta aos services concretos.

## 2. Estrutura criada

```text
apps/backend/src/common/crud/
  application/
    use-cases/
      executar-escrita-crud.use-case.ts
```

O caso de uso implementa `CrudEscritaPort` e delega para a porta injetada:

```ts
export class ExecutarEscritaCrud<E, C, U>
  implements CrudEscritaPort<E, C, U>
{
  create(dto, user) { return this.escrita.create(dto, user); }
  update(id, dto, user) { return this.escrita.update(id, dto, user); }
  remove(id, version, user) { return this.escrita.remove(id, version, user); }
}
```

Cada módulo registra o caso de uso com o service do recurso:

```ts
{
  provide: ExecutarEscritaCrud,
  useFactory: (service: UsersService) => new ExecutarEscritaCrud(service),
  inject: [UsersService],
}
```

## 3. Fluxo após a extração

```text
POST /<recurso>
  CrudControllerBase.create
    ExecutarEscritaCrud.create
      CrudEscritaPort -> CrudService.create

PATCH /<recurso>/:id
  CrudControllerBase.update
    ExecutarEscritaCrud.update
      CrudEscritaPort -> CrudService.update

DELETE /<recurso>/:id?version=N
  CrudControllerBase.remove
    ExecutarEscritaCrud.remove
      CrudEscritaPort -> CrudService.remove
```

## 4. Contratos preservados

| Operação | Rota |
|---|---|
| Criar | `POST /<recurso>` |
| Atualizar | `PATCH /<recurso>/:id` |
| Remover | `DELETE /<recurso>/:id?version=N` |

Status, payloads, validação, roles, concorrência otimista, soft-delete, hooks, transações, mascaramento e sincronização de relações continuam no `CrudService` sem alteração.

## 5. Testes

Novos testes do caso de uso:

| Arquivo | Casos |
|---|---:|
| `common/crud/application/use-cases/executar-escrita-crud.use-case.spec.ts` | 3 |

O `users.controller.spec.ts` passou a mockar a escrita via `ExecutarEscritaCrud`. O `create-crud-controller.spec.ts` continua passando o mesmo mock de serviço para as duas portas, já que o `CrudService` satisfaz leitura e escrita.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 58 | 352 |
| frontend | 28 | 126 |
| **Total** | **88** | **493** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 493 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

## 7. Arquivos alterados

Novos:

- `apps/backend/src/common/crud/application/use-cases/executar-escrita-crud.use-case.ts`
- Spec do caso de uso
- `docs/refactor/fase-13-escrita-crud.md`

Modificados:

- `apps/backend/src/users/users.controller.ts`
- `apps/backend/src/users/users.controller.spec.ts`
- `apps/backend/src/users/users.module.ts`
- `apps/backend/src/perfis/perfis.controller.ts`
- `apps/backend/src/perfis/perfis.module.ts`
- `apps/backend/src/categorias/categorias.controller.ts`
- `apps/backend/src/categorias/categorias.module.ts`
- `apps/backend/src/filmes/filmes.controller.ts`
- `apps/backend/src/filmes/filmes.module.ts`
- `docs/refactor/fase-12-leitura-crud.md` (nota)
- `docs/refactor/progresso-hexagonal.md`

## 8. O que permanece fora do escopo

- Mover a implementação de `create`/`update`/`remove` para o caso de uso com portas de repositório e transação.
- Hooks, validadores, sincronização de relações, concorrência otimista e soft-delete.
- Metadados, query, filtros, paginação e mascaramento.
- Algoritmo do `RolesSyncService`.

## 9. Próximos passos

A Fase 14 pode mover a lógica de leitura para `ConsultarCrud` com portas de repositório. A Fase 15 pode mover a escrita/metadados/hooks e a Fase 16 faz a consolidação. O balanço atualizado está em [progresso-hexagonal.md](./progresso-hexagonal.md).

> Nota: o `findOne` foi movido para o caso de uso na [Fase 14](./fase-14-findone-crud.md).

> Nota: a escrita foi consolidada como adapter de infraestrutura atrás de `CrudEscritaPort` na [Fase 18](./fase-18-consolidacao-escrita-crud.md).

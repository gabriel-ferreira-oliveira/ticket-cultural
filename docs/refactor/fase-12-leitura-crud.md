# Fase 12 — Costura de leitura no CRUD genérico

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `5969f1a` (Fase 11)  
Repositório: `ticket-cultural`

## 1. Objetivo

Separar a porta do controller genérico em leitura e escrita e introduzir o caso de uso `ConsultarCrud`. O controller passa a chamar o caso de uso para `findAll`, `findOne`, `getMeta`, `getFilterMeta` e `getFormMeta`; a escrita continua na porta `CrudEscritaPort`, satisfeita pelo `CrudService`.

Esta fase cria a costura de leitura. A implementação da query, filtros, paginação, mascaramento e hooks continua no `CrudService`; a lógica será movida para o caso de uso nas próximas fases.

## 2. Estrutura criada

```text
apps/backend/src/common/crud/
  application/
    ports/
      crud-leitura.port.ts
      crud-escrita.port.ts
      crud-controller.port.ts   # composição das duas
    use-cases/
      consultar-crud.use-case.ts
```

`CrudControllerPort` passou a estender `CrudEscritaPort` e `CrudLeituraPort`. O controller genérico recebe as duas portas separadas:

```ts
createCrudController(config)(
  escrita: CrudEscritaPort<E, C, U>,
  leitura: CrudLeituraPort<E>,
)
```

## 3. Fluxo após a extração

```text
GET /<recurso>
  CrudControllerBase.findAll
    ConsultarCrud.findAll
      CrudLeituraPort -> CrudService.findAll

POST/PATCH/DELETE /<recurso>
  CrudControllerBase.create/update/remove
    CrudEscritaPort -> CrudService.create/update/remove
```

Cada módulo registra `ConsultarCrud` com uma factory que injeta o service do recurso:

```ts
{
  provide: ConsultarCrud,
  useFactory: (service: UsersService) => new ConsultarCrud(service),
  inject: [UsersService],
}
```

## 4. Contratos preservados

| Operação | Rota |
|---|---|
| Listar | `GET /<recurso>` |
| Detalhar | `GET /<recurso>/:id` |
| Metadados | `GET /<recurso>/meta` |
| Filtros | `GET /<recurso>/meta/filters` |
| Formulário | `GET /<recurso>/meta/form` |
| Criar | `POST /<recurso>` |
| Atualizar | `PATCH /<recurso>/:id` |
| Remover | `DELETE /<recurso>/:id?version=N` |

Paginação, ordenação, filtros, relações, mascaramento, guards, soft-delete e concorrência otimista continuam inalterados. A mudança é de composição e tipagem.

## 5. Testes

Novos testes do caso de uso:

| Arquivo | Casos |
|---|---:|
| `common/crud/application/use-cases/consultar-crud.use-case.spec.ts` | 3 |

O `users.controller.spec.ts` passou a fornecer o mock de leitura. O `create-crud-controller.spec.ts` passa o mesmo mock de serviço para as portas de escrita e leitura, já que o `CrudService` satisfaz ambas.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 57 | 349 |
| frontend | 28 | 126 |
| **Total** | **87** | **490** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 490 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

## 7. Arquivos alterados

Novos:

- `apps/backend/src/common/crud/application/ports/crud-leitura.port.ts`
- `apps/backend/src/common/crud/application/ports/crud-escrita.port.ts`
- `apps/backend/src/common/crud/application/use-cases/consultar-crud.use-case.ts`
- Spec do caso de uso
- `docs/refactor/fase-12-leitura-crud.md`

Modificados:

- `apps/backend/src/common/crud/application/ports/crud-controller.port.ts`
- `apps/backend/src/common/crud/create-crud-controller.ts`
- `apps/backend/src/common/crud/create-crud-controller.spec.ts`
- `apps/backend/src/users/users.controller.ts`
- `apps/backend/src/users/users.controller.spec.ts`
- `apps/backend/src/users/users.module.ts`
- `apps/backend/src/perfis/perfis.controller.ts`
- `apps/backend/src/perfis/perfis.module.ts`
- `apps/backend/src/categorias/categorias.controller.ts`
- `apps/backend/src/categorias/categorias.module.ts`
- `apps/backend/src/filmes/filmes.controller.ts`
- `apps/backend/src/filmes/filmes.module.ts`
- `docs/refactor/fase-11-porta-controller-crud.md` (nota)
- `docs/refactor/progresso-hexagonal.md`

## 8. O que permanece fora do escopo

- Mover a implementação de `findAll`/`findOne`/metadados para o caso de uso com portas de repositório.
- Query builder, filtros, paginação, mascaramento e hooks de leitura.
- Escrita (`create`/`update`/`remove`) atrás de caso de uso.
- Algoritmo do `RolesSyncService`.

## 9. Próximos passos

A Fase 13 pode criar a costura de escrita (`create`/`update`/`remove`) com casos de uso próprios. A Fase 14 pode mover a lógica de leitura para `ConsultarCrud` com portas de repositório. O balanço atualizado está em [progresso-hexagonal.md](./progresso-hexagonal.md).

> Nota: a costura de escrita foi criada na [Fase 13](./fase-13-escrita-crud.md).

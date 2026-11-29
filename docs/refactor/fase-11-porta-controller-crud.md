# Fase 11 — Porta no controller genérico de CRUD

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `0e06fa7` (Fase 10)  
Repositório: `ticket-cultural`

## 1. Objetivo

Inverter a dependência do controller genérico de CRUD: `createCrudController` deixa de depender de `CrudService` e passa a depender da porta `CrudControllerPort`. Nenhuma rota, status, payload ou regra de negócio foi alterada.

Esta fase é uma fronteira de tipos. O `CrudService` continua sendo a implementação usada em runtime; a diferença é que o controller genérico não conhece mais a classe concreta.

## 2. Estrutura criada

```text
apps/backend/src/common/crud/
  application/
    ports/
      crud-controller.port.ts
```

A porta declara as operações consumidas pelo controller:

- `create`
- `findAll`
- `getMeta`
- `getFilterMeta`
- `getFormMeta`
- `findOne`
- `update`
- `remove`

O controller não precisa de `getSearchFilterConfig`, que permanece interno ao serviço.

## 3. Como a inversão funciona sem token de DI

Os controllers derivados continuam recebendo o serviço concreto no construtor e repassando para `super(...)`:

```ts
const BaseCrudController = createCrudController(userCrudConfig);

export class UsersController extends BaseCrudController {
  constructor(usersService: UsersService, ...) {
    super(usersService);
  }
}
```

Como o `CrudService` satisfaz estruturalmente `CrudControllerPort`, o TypeScript aceita a passagem sem cast. Não foi necessário criar um token Nest nem um provider adicional, porque a classe base gerada nunca é instanciada diretamente pelo container: quem é instanciado é o controller derivado, que fornece o serviço explicitamente.

## 4. Contratos preservados

Todas as rotas genéricas continuam iguais:

| Operação | Rota |
|---|---|
| Criar | `POST /<recurso>` |
| Listar | `GET /<recurso>` |
| Detalhar | `GET /<recurso>/:id` |
| Atualizar | `PATCH /<recurso>/:id` |
| Remover | `DELETE /<recurso>/:id?version=N` |
| Metadados | `GET /<recurso>/meta` |
| Filtros | `GET /<recurso>/meta/filters` |
| Formulário | `GET /<recurso>/meta/form` |

Roles, guards, validação, concorrência otimista, soft-delete, hooks e serialização continuam no `CrudService` sem alteração.

## 5. Testes

Nenhum teste novo foi necessário: a mudança é de tipagem e não altera o comportamento em runtime. A suíte existente cobre o controller genérico, os quatro recursos e a integração HTTP. O `typecheck` valida que `UsersService`, `PerfisService`, `CategoriasService` e `FilmesService` satisfazem a porta.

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

## 7. Arquivos alterados

Novos:

- `apps/backend/src/common/crud/application/ports/crud-controller.port.ts`
- `docs/refactor/fase-11-porta-controller-crud.md`
- `docs/refactor/progresso-hexagonal.md`

Modificados:

- `apps/backend/src/common/crud/create-crud-controller.ts`
- `docs/refactor/fase-10-sincronizacao-roles.md` (nota de continuidade)

## 8. O que permanece fora do escopo

- Mover a implementação das operações de CRUD (`create`, `findAll`, `update`, `remove`, metadados) para casos de uso e portas de persistência.
- Hooks, validadores, mascaramento, query builder e metadados por reflexão.
- Schema SQLite, frontend e decisões de produto do Ticket Cultural.

## 9. Próximos passos

As próximas fases devem migrar o motor de CRUD por operação, começando pela leitura (`findAll`/`findOne`) e depois escrita, mantendo os hooks e regras atuais intactos. O balanço detalhado está em [progresso-hexagonal.md](./progresso-hexagonal.md).

> Nota: a costura de leitura foi criada na [Fase 12](./fase-12-leitura-crud.md).

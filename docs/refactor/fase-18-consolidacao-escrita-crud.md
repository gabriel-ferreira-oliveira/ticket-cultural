# Fase 18 — Consolidar a escrita do CRUD como adapter de infraestrutura

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `383591e` (Fase 17)  
Repositório: `ticket-cultural`

## 1. Objetivo

Fechar a fronteira da escrita do CRUD genérico sem reescrever as regras do Ticket Cultural:

- expor a escrita por uma porta explícita (`CrudEscritaPort`);
- fazer o motor genérico (`CrudService`) declarar essa porta como seu contrato;
- ligar cada módulo ao token `CRUD_ESCRITA_PORT`, de modo que `ExecutarEscritaCrud` dependa apenas da abstração;
- manter hooks, validadores, transação, concorrência otimista, soft-delete, relações e mascaramento exatamente como estavam.

O algoritmo de escrita **não** foi movido para `application`. Ele permanece no `CrudService`, que é o adapter compartilhado de infraestrutura definido no [ADR-005](../adr/005-crud-generico-como-adapter.md). Os hooks e validadores dos quatro recursos são as próprias regras dos casos de uso do Ticket Cultural e não foram alterados.

## 2. Estrutura final

```text
apps/backend/src/common/crud/
  application/
    ports/
      crud-escrita.port.ts        # contrato + token CRUD_ESCRITA_PORT
    use-cases/
      executar-escrita-crud.use-case.ts
  infrastructure/
    adapters/
      typeorm-crud-registro-leitura.adapter.ts
      typeorm-crud-lista-leitura.adapter.ts
  crud.service.ts                 # CrudService implements CrudEscritaPort
```

Cada módulo de recurso (`users`, `perfis`, `categorias`, `filmes`) registra:

```ts
{ provide: CRUD_ESCRITA_PORT, useExisting: UsersService },
{
  provide: ExecutarEscritaCrud,
  useFactory: (escrita: CrudEscritaPort<User, CreateManagedUserDto, UpdateManagedUserDto>) =>
    new ExecutarEscritaCrud(escrita),
  inject: [CRUD_ESCRITA_PORT],
}
```

Assim, o composition root escolhe o adapter concreto, mas o caso de uso só conhece a porta.

## 3. Fluxo após a consolidação

```text
POST /<recurso>
PATCH /<recurso>/:id
DELETE /<recurso>/:id?version=N
  CrudControllerBase
    ExecutarEscritaCrud          # application, depende só da porta
      CRUD_ESCRITA_PORT
        UsersService | PerfisService | CategoriasService | FilmesService
          CrudService            # adapter compartilhado (TypeORM + hooks)
```

## 4. Contratos preservados

| Operação | Comportamento |
|---|---|
| `POST /<recurso>` | `201`, validação, hooks e payload iguais |
| `PATCH /<recurso>/:id` | `200`, versão otimista e conflitos iguais |
| `DELETE /<recurso>/:id?version=N` | `204`, soft-delete/hard-delete iguais |
| Erros | `ValidationException`, `BusinessException` e `ApiErrorResponse` inalterados |
| Permissões | `FORBIDDEN_SENSITIVE_FIELD` e mascaramento inalterados |
| Relações | `syncRelations` e validação de opções ativas inalterados |
| Hooks | `before`, `after`, `afterCommit` e `afterFind` inalterados por recurso |

Nenhuma rota, DTO, status ou mensagem foi alterada.

## 5. Por que a escrita permanece no adapter

Mover `create`/`update`/`remove` para dentro de `ExecutarEscritaCrud` exigiria levar junto:

- validadores de e-mail único, último administrador, nome único, ações de perfil, categoria/filme e vínculos;
- hooks de hash de senha, normalização, defaults e invalidação de cache;
- regras de sincronização de relações específicas de cada recurso.

Esses hooks são regras dos casos de uso do Ticket Cultural. Reescrevê-los violaria a restrição de não alterar os casos de uso. O [ADR-005](../adr/005-crud-generico-como-adapter.md) já definia o CRUD genérico como infraestrutura compartilhada; esta fase apenas torna essa fronteira explícita e verificável.

## 6. Testes

Nenhum teste novo foi necessário: a fiação dos quatro módulos é exercitada pelo `crud-flow.integration.spec.ts`, que sobe a aplicação Nest com os tokens reais, e o caso de uso continua coberto por `executar-escrita-crud.use-case.spec.ts`.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 60 | 364 |
| frontend | 28 | 126 |
| **Total** | **90** | **505** |

## 7. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 505 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

## 8. Arquivos alterados

- `apps/backend/src/common/crud/application/ports/crud-escrita.port.ts`
- `apps/backend/src/common/crud/crud.service.ts`
- `apps/backend/src/users/users.module.ts`
- `apps/backend/src/perfis/perfis.module.ts`
- `apps/backend/src/categorias/categorias.module.ts`
- `apps/backend/src/filmes/filmes.module.ts`
- `docs/adr/005-crud-generico-como-adapter.md` (nota de implementação)
- `docs/refactor/fase-18-consolidacao-escrita-crud.md`
- `docs/refactor/progresso-hexagonal.md`

## 9. Encerramento

Com esta fase, não há mais fases planejadas para a migração hexagonal do backend. O que resta no `CrudService` é infraestrutura intencional, não dívida de migração. O balanço final está em [progresso-hexagonal.md](./progresso-hexagonal.md).

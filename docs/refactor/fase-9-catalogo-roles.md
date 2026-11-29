# Fase 9 — Extração da leitura do catálogo de roles

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `1ebb8ec` (Fase 8)  
Repositório: `ticket-cultural`

## 1. Objetivo

Extrair `GET /roles` para `domain`, `application` e `infrastructure`, removendo o `Repository<Funcionalidade>` do controller. O `POST /roles/sync` continua no `RolesSyncService` nesta fatia.

## 2. Estrutura criada

```text
apps/backend/src/perfis/
  domain/
    catalogo-roles.ts
  application/
    ports/
      catalogo-roles.port.ts
    use-cases/
      consultar-catalogo-roles.use-case.ts
  infrastructure/
    adapters/
      typeorm-catalogo-roles.adapter.ts
```

- `domain` define `FuncionalidadeCatalogo` e `AcaoCatalogo`, sem dependências de framework.
- `application` expõe a porta `CatalogoRolesPort` e o caso de uso `ConsultarCatalogoRoles`.
- `infrastructure` implementa a leitura via TypeORM, incluindo ordenação, filtro de ações ativas e montagem da role.
- `PerfisModule` atua como composition root, ligando a porta, o adapter e o caso de uso.

## 3. Fluxo após a extração

```text
GET /roles
  RolesCatalogController.getRoles
    ConsultarCatalogoRoles.executar
      CatalogoRolesPort -> TypeOrmCatalogoRolesAdapter
        Repository<Funcionalidade>.find
```

O controller deixou de importar `TypeORM`, `InjectRepository`, `Repository`, `IsNull` e a entidade `Funcionalidade`. Ele depende apenas do caso de uso e do `RolesSyncService` (usado por `POST /roles/sync`).

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| `GET /roles` autenticado com `perfis:read` | `200 { funcionalidades: [...] }` |
| Ordenação | Funcionalidades por `nome` e ações por `acao`, ambas ascendentes |
| Filtro | Apenas funcionalidades e ações não deletadas |
| Formato da ação | `{ id, acao, role: "<funcionalidade>:<acao>" }` |
| Sem funcionalidades ativas | `{ funcionalidades: [] }` |
| Sem token | `401` |
| Sem a role `perfis:read` | `403` |

A consulta, a ordenação e a montagem das roles foram movidas para o adapter sem alteração de regra. Nenhum caso de uso do Ticket Cultural foi alterado.

## 5. Testes

Novos testes unitários:

| Arquivo | Casos |
|---|---:|
| `perfis/application/use-cases/consultar-catalogo-roles.use-case.spec.ts` | 2 |
| `perfis/infrastructure/adapters/typeorm-catalogo-roles.adapter.spec.ts` | 3 |

O `roles-catalog.controller.spec.ts` passou a mockar o caso de uso, mantendo a verificação de delegação, dos guards e do `POST /roles/sync`. A integração `crud-flow.integration.spec.ts` continua exercitando `GET /roles` com o banco real.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 54 | 342 |
| frontend | 28 | 126 |
| **Total** | **84** | **483** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 483 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

Os avisos de build são os mesmos das fases anteriores: orçamento do bundle inicial do frontend, `@repo/utils` consumido como CommonJS e ausência de `outputs` para testes no Turborepo.

## 7. Arquivos alterados

Novos:

- `apps/backend/src/perfis/domain/catalogo-roles.ts`
- `apps/backend/src/perfis/application/ports/catalogo-roles.port.ts`
- `apps/backend/src/perfis/application/use-cases/consultar-catalogo-roles.use-case.ts`
- `apps/backend/src/perfis/infrastructure/adapters/typeorm-catalogo-roles.adapter.ts`
- Specs correspondentes
- `docs/refactor/fase-9-catalogo-roles.md`

Modificados:

- `apps/backend/src/perfis/roles-catalog.controller.ts`
- `apps/backend/src/perfis/roles-catalog.controller.spec.ts`
- `apps/backend/src/perfis/perfis.module.ts`
- `docs/refactor/fase-8-ativacao-usuario.md` (nota de continuidade)

## 8. O que permanece fora do escopo

- `POST /roles/sync`, que segue no `RolesSyncService`.
- Migração dos casos de uso genéricos de CRUD (`CrudService`, hooks, DTOs, controllers gerados).
- Schema SQLite, frontend e decisões de produto do Ticket Cultural.

## 9. Próximos passos

O próximo incremento pode extrair o `POST /roles/sync` para um caso de uso com portas de transação e repositórios, ou iniciar a leitura do CRUD genérico (`GET` de listagem e detalhe). Cada incremento deve manter a caracterização HTTP e repetir os quatro gates antes do commit.

> Nota: o disparo da sincronização foi migrado na [Fase 10](./fase-10-sincronizacao-roles.md).

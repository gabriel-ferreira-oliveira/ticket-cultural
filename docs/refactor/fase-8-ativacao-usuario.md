# Fase 8 — Extração da ativação de usuário para portas hexagonais

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `d00163a` (Fase 7)  
Repositório: `ticket-cultural`

## 1. Objetivo

Extrair `PATCH /users/:id/activate` para `domain`, `application` e `infrastructure`, seguindo o [ADR-003](../adr/003-layout-hexagonal-incremental.md), sem alterar a rota, o status, o corpo da resposta ou o formato `ApiErrorResponse`.

`UsersService.activate` permanece como implementação de infraestrutura, preservando transação, `ultimoUsuarioId`, incremento de `version` e invalidação do cache de permissões. O adapter apenas delega e projeta os campos públicos do usuário.

## 2. Estrutura criada

```text
apps/backend/src/users/
  domain/
    usuario-ativado.ts
  application/
    ports/
      ativacao-usuario.port.ts
    use-cases/
      ativar-usuario.use-case.ts
  infrastructure/
    adapters/
      typeorm-ativacao-usuario.adapter.ts
```

- `domain` contém apenas `UsuarioAtivado`, com os campos públicos devolvidos pela ativação.
- `application` delega a ativação à porta `AtivacaoUsuarioPort`.
- `infrastructure` adapta `UsersService.activate` e projeta o resultado, omitindo `senha` e `perfis`.
- `UsersModule` atua como composition root, ligando a porta, o adapter e o caso de uso.

## 3. Fluxo após a extração

```text
PATCH /users/:id/activate
  UsersController.activate
    AtivarUsuario.executar
      AtivacaoUsuarioPort -> TypeOrmAtivacaoUsuarioAdapter -> UsersService.activate
```

O `UsersService.activate` passou a aceitar `{ id: string } | null` em vez de `AuthenticatedUser | null`. A mudança apenas desacopla o serviço do tipo de principal HTTP; a única informação usada continua sendo `actor?.id`.

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| Ativação com sucesso | `200` com `id`, `email`, `nome`, `ativo: true`, `version` incrementada, `createdAt`, `updatedAt`, `deletedAt: null` e `ultimoUsuarioId` do ator |
| Resposta da ativação | Não expõe `senha` nem `perfis` |
| Usuário inexistente ou soft-deleted | `404 USER_NOT_FOUND` |
| UUID inválido | `400` pelo `ParseUUIDPipe` |
| Sem token JWT | `401` |
| Sem a role `users:activate` | `403` |

A transação, o incremento de `version` e a invalidação do cache de permissões continuam dentro de `UsersService.activate`. Nenhuma regra de produto do Ticket Cultural foi alterada.

## 5. Testes

Novos testes unitários:

| Arquivo | Casos |
|---|---:|
| `users/application/use-cases/ativar-usuario.use-case.spec.ts` | 3 |
| `users/infrastructure/adapters/typeorm-ativacao-usuario.adapter.spec.ts` | 3 |

O `users.controller.spec.ts` ganhou dois casos para a ativação (delegação com o id do ator e propagação de erro). A caracterização em `crud-flow.integration.spec.ts` passou a validar o corpo completo da ativação: campos públicos, `version: 2`, `deletedAt: null`, `ultimoUsuarioId` preenchido e ausência de `senha`.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 52 | 337 |
| frontend | 28 | 126 |
| **Total** | **82** | **478** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 478 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

Os avisos de build são os mesmos das fases anteriores: orçamento do bundle inicial do frontend, `@repo/utils` consumido como CommonJS e ausência de `outputs` para testes no Turborepo.

## 7. Arquivos alterados

Novos:

- `apps/backend/src/users/domain/usuario-ativado.ts`
- `apps/backend/src/users/application/ports/ativacao-usuario.port.ts`
- `apps/backend/src/users/application/use-cases/ativar-usuario.use-case.ts`
- `apps/backend/src/users/infrastructure/adapters/typeorm-ativacao-usuario.adapter.ts`
- Specs correspondentes
- `docs/refactor/fase-8-ativacao-usuario.md`

Modificados:

- `apps/backend/src/users/users.controller.ts`
- `apps/backend/src/users/users.controller.spec.ts`
- `apps/backend/src/users/users.module.ts`
- `apps/backend/src/users/users.service.ts`
- `apps/backend/src/crud-flow.integration.spec.ts`
- `docs/refactor/fase-7-rbac-guard-port.md` (nota de continuidade)

## 8. O que permanece fora do escopo

- Migração dos casos de uso genéricos de CRUD (`CrudService`, hooks, DTOs, controllers gerados).
- Modelo de RBAC, catálogo de roles e cache de permissões.
- Schema SQLite, frontend e decisões de produto do Ticket Cultural.

## 9. Próximos passos

O próximo incremento natural é iniciar a leitura do CRUD genérico (`GET` de listagem e detalhe) ou extrair outro fluxo customizado, como a sincronização de roles de perfis. Cada incremento deve manter a caracterização HTTP e repetir os quatro gates antes do commit.

> Nota: a leitura do catálogo de roles foi migrada na [Fase 9](./fase-9-catalogo-roles.md).

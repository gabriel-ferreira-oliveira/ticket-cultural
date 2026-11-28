# Fase 0 — Baseline da refatoração hexagonal

Data: 28/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `850153f`  
Repositório: `ticket-cultural`

## 1. Objetivo

Registrar o comportamento real do starter antes de qualquer mudança estrutural, de modo que a refatoração possa ser verificada contra uma linha de base objetiva.

Esta fase não implementa o Ticket Cultural. O documento de arquitetura do Ticket Cultural permanece como referência externa, conforme o [ADR-001](../adr/001-escopo-da-refatoracao.md).

## 2. Ambiente

| Item | Valor |
|---|---|
| Node.js | `v24.15.0` |
| pnpm | `9.0.0` |
| Gerenciador do monorepo | Turborepo |
| Banco | SQLite |
| Backend | NestJS 11 + Express 5 |
| Frontend | Angular 21 |

A instalação inicial falhou com `ERR_PNPM_ENOSPC` porque o disco `C:` estava sem espaço. Foram removidos apenas caches de ferramentas e temporários antigos; nenhum arquivo do projeto ou documento do usuário foi apagado. A instalação foi retomada com sucesso.

## 3. Comandos e resultados

### 3.1 Instalação

```bash
pnpm install --frozen-lockfile
```

Resultado: sucesso, 1.101 pacotes instalados.

### 3.2 Typecheck

```bash
pnpm typecheck
```

Resultado: sucesso, 4 tarefas (`@repo/utils`, backend e frontend).

### 3.3 Lint

O script oficial do backend usa `eslint ... --fix`. Para capturar o estado real sem corrigir automaticamente, a primeira execução foi feita sem `--fix`:

```bash
pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"
```

Resultado inicial: **13 erros**, todos corrigíveis:

- 12 erros de formatação (`prettier/prettier`) em `crud.service.ts` e `crud.service.spec.ts`;
- 1 erro `@typescript-eslint/no-unnecessary-type-assertion` em `crud.service.ts`.

Depois da correção automática, o lint passou sem erros. O frontend ainda não possui script de lint próprio.

### 3.4 Testes

```bash
pnpm test
```

Resultado inicial, antes do teste de caracterização:

| Pacote | Suítes | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 29 | 251 |
| frontend | 28 arquivos | 126 |
| **Total** | — | **392** |

Depois da inclusão de `auth-characterization.integration.spec.ts`, a revalidação final registrou:

| Pacote | Suítes | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 30 | 259 |
| frontend | 28 arquivos | 126 |
| **Total** | — | **400** |

Todos passaram. O comando `test` do Turborepo depende de `build`, portanto o build do backend e do frontend também foi executado nessa etapa.

### 3.5 Build

```bash
pnpm build
```

Resultado: sucesso.

Avisos existentes, não bloqueantes:

- bundle inicial do frontend com `643,40 kB`, acima do orçamento de `500 kB`;
- `@repo/utils` consumido como CommonJS por `categorias-page.component.ts`;
- o Turborepo não encontrou arquivos de saída configurados para as tarefas de teste.

### 3.6 Revalidação final

Depois dos ADRs, do teste de caracterização e das correções de lint, os quatro gates foram executados novamente:

| Gate | Resultado |
|---|---|
| `pnpm typecheck` | 4 tarefas com sucesso |
| ESLint sem `--fix` | sem erros |
| `pnpm test` | 400 testes passando |
| `pnpm build` | 3 tarefas com sucesso |

Os avisos de build continuam os mesmos da subseção 3.5.

## 4. Inventário de rotas

O inventário completo está em [inventario-rotas.md](./inventario-rotas.md).

Resumo:

- API sem prefixo global, servida em `http://localhost:3000`;
- Swagger em `/api/docs`;
- autenticação por `Authorization: Bearer <jwt>`;
- CRUD genérico para `users`, `perfis`, `categorias` e `filmes`;
- catálogo de permissões em `/roles`;
- rotas de autenticação em `/auth`.

## 5. Caracterização dos 500 atuais

Foi criado o teste [auth-characterization.integration.spec.ts](../../apps/backend/src/auth/auth-characterization.integration.spec.ts). Ele sobe a aplicação **sem** `ValidationPipe` global, exatamente como `main.ts` faz hoje. Os testes existentes de autenticação e de CRUD adicionam o pipe manualmente e, por isso, não reproduzem a produção.

Comportamento observado:

| Caso | Payload | Resultado atual |
|---|---|---|
| Login com tipos inválidos | `{"email":123,"senha":123}` | `500 INTERNAL_ERROR` |
| Login sem corpo | `{}` | `401 UNAUTHORIZED` |
| Login com credenciais erradas | `{"email":"admin@ueg.br","senha":"errada"}` | `400 AUTH_INVALID_CREDENTIALS` |
| Cadastro sem campos | `{}` | `500 INTERNAL_ERROR` |
| Recuperação sem e-mail | `{}` | `500 INTERNAL_ERROR` |
| Reset com token válido e sem nova senha | `{"token":"..."}` | `500 INTERNAL_ERROR` |
| Reset com token inválido | `{"token":"invalido","newPassword":"123456"}` | `400 AUTH_INVALID_TOKEN` |

Causas confirmadas:

1. `main.ts` não registra `ValidationPipe` global.
2. Os DTOs de `auth` existem, mas não são aplicados nas rotas.
3. O `LocalAuthGuard` roda antes de qualquer pipe; payloads ausentes viram `401`, mas tipos inválidos chegam ao serviço.
4. `UsersService.findByEmail` e `findByEmailWithPassword` chamam `.trim()` sem validar o tipo.
5. `UsersService.registerSelf` chama `.toLowerCase()`/`.trim()` sem validar o tipo.
6. `AuthController.resetPassword` chama `bcrypt.hash(newPassword)` sem validar o campo.
7. `AllExceptionsFilter` converte erros desconhecidos em `500 INTERNAL_ERROR`, sem vazar stack.

Os testes de caracterização mantêm as expectativas atuais de `500` e estão marcados com “bug atual”. A Fase 1 deve alterar essas expectativas para `400` e corrigir as causas, sem mudar as rotas de sucesso.

## 6. O que está protegido pela baseline

- Rotas e métodos HTTP existentes.
- Status de sucesso atuais, incluindo `201` em `POST /auth/login`.
- Formato de erro `ApiErrorResponse`.
- Contrato de login (`access_token`) e de `GET /auth/me/roles`.
- CRUD genérico, paginação, metadados, soft delete e versionamento.
- RBAC dinâmico e catálogo de permissões.
- Schema SQLite e migrations existentes.
- Frontend Angular e suas rotas.

## 7. Decisões registradas

As decisões estruturais da refatoração estão nos ADRs:

- [ADR-001 — Refatorar apenas o starter existente](../adr/001-escopo-da-refatoracao.md)
- [ADR-002 — Preservar contratos HTTP e comportamento observável](../adr/002-preservacao-de-contratos.md)
- [ADR-003 — Adotar layout hexagonal incremental dentro do NestJS](../adr/003-layout-hexagonal-incremental.md)
- [ADR-004 — Usar testes de caracterização como rede de segurança](../adr/004-testes-de-caracterizacao.md)
- [ADR-005 — Manter o CRUD genérico como adapter de infraestrutura](../adr/005-crud-generico-como-adapter.md)
- [ADR-006 — Quality gates obrigatórios por fase](../adr/006-quality-gates.md)

## 8. Próxima fase

A Fase 1 deve:

1. Reproduzir os 500 em testes que hoje esperam o comportamento correto.
2. Aplicar validação de entrada no adaptador HTTP sem alterar os contratos de sucesso.
3. Tratar falhas de mailer como erro de negócio, não como 500 genérico.
4. Atualizar os testes de caracterização para `400`.
5. Manter `typecheck`, `lint`, `test` e `build` verdes.

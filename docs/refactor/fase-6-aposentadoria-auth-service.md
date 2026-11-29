# Fase 6 — Aposentadoria da fachada `AuthService`

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `399c6b7` (Fase 5)  
Repositório: `ticket-cultural`

## 1. Objetivo

Remover a fachada temporária `AuthService`, fazendo `AuthController` e `LocalStrategy` dependerem diretamente dos casos de uso já extraídos, sem alterar rotas, status, payloads ou o formato `ApiErrorResponse`.

A fachada existia apenas para delegar aos casos de uso e traduzir erros de domínio em `BusinessException`. Nesta fatia, a delegação passou a ser direta e o mapeamento foi movido para as mesmas bordas onde os erros atravessam para HTTP: `LocalStrategy` e `AuthController.resetPassword`.

## 2. Estrutura após a remoção

```text
apps/backend/src/auth/
  application/
    use-cases/
      cadastrar-usuario.use-case.ts
      consultar-roles-usuario.use-case.ts
      gerar-token.use-case.ts
      redefinir-senha.use-case.ts
      solicitar-recuperacao-senha.use-case.ts
      validar-credenciais.use-case.ts
  infrastructure/
    mappers/
      auth-error.mapper.ts
  strategies/
    local.strategy.ts
  auth.controller.ts
  auth.module.ts
```

`auth.service.ts` e `auth.service.spec.ts` foram removidos. `AuthModule` deixou de prover e exportar `AuthService`; continuam exportados `RecoveryService` e `SolicitarRecuperacaoSenhaAdministrativa`, usados fora do módulo.

## 3. Fluxo após a extração

| Handler / componente | Dependência direta |
|---|---|
| `POST /auth/register` | `CadastrarUsuario` |
| `GET /auth/me/roles` | `ConsultarRolesUsuario` |
| `POST /auth/login` | `LocalStrategy` → `ValidarCredenciais`; `AuthController` → `GerarToken` |
| `POST /auth/forgot-password` | `SolicitarRecuperacaoSenha` |
| `POST /auth/reset-password` | `RedefinirSenha` + `mapearErroDeAutenticacao` |

O `AuthController` não conhece mais nenhum serviço de fachada. A `LocalStrategy` valida as credenciais pelo caso de uso e traduz `CredenciaisInvalidasError` e `UsuarioInativoError` para os mesmos códigos HTTP anteriores.

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| Login com credenciais inválidas | `400 AUTH_INVALID_CREDENTIALS` |
| Login com usuário inativo | `400 AUTH_USER_INACTIVE` |
| Login com tipos inválidos | `400 VALIDATION_ERROR` |
| Reset com token inválido/expirado | `400 AUTH_INVALID_TOKEN` |
| `forgot-password` com falha de e-mail | `201` com mensagem genérica, sem alteração |
| `register` e `me/roles` | Payloads e status inalterados |

O mapeamento de erros de domínio continua sendo feito por `mapearErroDeAutenticacao`, agora chamado diretamente pelas bordas que expõem HTTP. Erros inesperados continuam propagando sem alteração. Nenhuma regra de produto ou caso de uso do Ticket Cultural foi alterado.

## 5. Testes

- `auth.service.spec.ts` foi removido com a fachada (15 testes).
- `strategies/local.strategy.spec.ts` foi criado com 5 casos: delegação, credenciais não textuais, mapeamento de `CredenciaisInvalidasError`, mapeamento de `UsuarioInativoError` e propagação de erro inesperado.
- `auth.controller.spec.ts` passou a mockar os casos de uso diretamente. Além de manter os casos existentes, ganhou um teste de login bem-sucedido ligando `ValidarCredenciais` a `GerarToken`.
- O caso de token inválido no controller agora parte de `TokenRecuperacaoInvalidoError`, verificando o mapeamento real até `400 AUTH_INVALID_TOKEN`.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 50 | 329 |
| frontend | 28 | 126 |
| **Total** | **80** | **470** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 470 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

Os avisos de build são os mesmos das fases anteriores: orçamento do bundle inicial do frontend, `@repo/utils` consumido como CommonJS e ausência de `outputs` para testes no Turborepo.

## 7. Arquivos alterados

Novos:

- `apps/backend/src/auth/strategies/local.strategy.spec.ts`
- `docs/refactor/fase-6-aposentadoria-auth-service.md`

Modificados:

- `apps/backend/src/auth/auth.controller.ts`
- `apps/backend/src/auth/auth.controller.spec.ts`
- `apps/backend/src/auth/auth.module.ts`
- `apps/backend/src/auth/strategies/local.strategy.ts`
- `docs/refactor/fase-5-reset-administrativo.md` (nota de continuidade)

Removidos:

- `apps/backend/src/auth/auth.service.ts`
- `apps/backend/src/auth/auth.service.spec.ts`

## 8. O que permanece fora do escopo

- CRUD genérico, RBAC, schema SQLite e frontend.
- Regras de negócio e decisões de produto do Ticket Cultural.
- Mudanças no formato do JWT ou no `PermissionsService`.

## 9. Próximos passos

O módulo de autenticação não possui mais fachada legada. O próximo candidato natural é a fronteira do CRUD genérico/RBAC, que ainda concentra `CrudService`, controllers gerados e guards. A migração deve ser fatiada por fluxo, mantendo a caracterização HTTP e repetindo os quatro gates antes de cada commit.

> Nota: a fronteira RBAC foi iniciada na [Fase 7](./fase-7-rbac-guard-port.md).

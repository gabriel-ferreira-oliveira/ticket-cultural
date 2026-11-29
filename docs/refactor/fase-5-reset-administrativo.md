# Fase 5 — Extração do reset administrativo de senha para portas hexagonais

Data: 28/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `16ecb38` (Fase 4)  
Repositório: `ticket-cultural`

## 1. Objetivo

Extrair `POST /users/:id/reset-password` para `application` e `infrastructure`, conforme o [ADR-003](../adr/003-layout-hexagonal-incremental.md), sem alterar rotas, status, payloads ou o formato `ApiErrorResponse`.

O fluxo reutiliza as portas `TokenRecuperacaoPort` e `EmailRecuperacaoPort` criadas na Fase 3 e adiciona uma porta específica para a busca administrativa do usuário. `UsersService.findById`, `RecoveryService` e `MailerService` permanecem como implementações de infraestrutura; o adapter apenas delega. Nenhuma regra de produto ou caso de uso do Ticket Cultural foi alterado.

## 2. Estrutura criada

```text
apps/backend/src/auth/
  application/
    ports/
      usuario-administrativo.port.ts
    use-cases/
      solicitar-recuperacao-senha-administrativa.use-case.ts
  infrastructure/
    adapters/
      typeorm-usuario-administrativo.adapter.ts
```

- `domain` reutiliza `UsuarioRecuperacao` (`{ id, email }`), já existente desde a Fase 3.
- `application` orquestra a busca do usuário, a geração do token e o envio do e-mail, retornando a mensagem de sucesso.
- `infrastructure` adapta `UsersService.findById` para o tipo de domínio, expondo apenas `id` e `email`.
- `AuthModule` segue como composition root, ligando a nova porta, o caso de uso e as portas de token/e-mail já existentes.
- `UsersModule` mantém apenas o `forwardRef(() => AuthModule)`; o `MailerModule` deixou de ser importado porque o controller não depende mais do `MailerService`.

## 3. Fluxo após a extração

```text
POST /users/:id/reset-password
  UsersController.resetPassword
    SolicitarRecuperacaoSenhaAdministrativa.executar
      UsuarioAdministrativoPort -> TypeOrmUsuarioAdministrativoAdapter -> UsersService.findById
      TokenRecuperacaoPort -> RecoveryService.generateToken
      EmailRecuperacaoPort -> MailerEmailRecuperacaoAdapter -> MailerService.sendPasswordResetEmail
```

O controller deixou de depender de `UsersService`, `RecoveryService` e `MailerService` para esse fluxo. A ordem original — buscar usuário, gerar token e enviar e-mail — foi preservada.

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| Reset com usuário existente | `201 { message: "E-mail de recuperação de senha enviado com sucesso." }` |
| Reset com usuário inexistente ou soft-deleted | `404 USER_NOT_FOUND`, sem gerar token nem enviar e-mail |
| Falha no envio do e-mail | `503 EMAIL_SEND_FAILED`, propagando o erro original |
| Falha no envio do e-mail | O token **não** é removido, preservando o comportamento anterior |
| UUID inválido | `400`, mantido pelo `ParseUUIDPipe` |
| Sem token JWT | `401`, mantido pelos guards de `@Operation` |
| Sem a role `users:reset-password` | `403`, mantido pelos guards de `@Operation` |

A mensagem de sucesso e o status observável permanecem os mesmos. O status é `201` porque `@Post` usa o padrão do NestJS; a anotação Swagger pré-existente declarava `200` e não foi alterada nesta fatia.

O fluxo administrativo continua sem remover o token quando o mailer falha. Isso é intencionalmente diferente de `forgot-password`, que remove o token nessa situação, e foi coberto por teste para evitar regressão.

## 5. Testes

Novos testes unitários:

| Arquivo | Casos |
|---|---:|
| `application/use-cases/solicitar-recuperacao-senha-administrativa.use-case.spec.ts` | 3 |
| `infrastructure/adapters/typeorm-usuario-administrativo.adapter.spec.ts` | 2 |

O `users.controller.spec.ts` foi reescrito para mockar apenas o caso de uso, verificando a delegação e a propagação de erros. A caracterização HTTP ganhou dois casos: sucesso com admin autenticado (`201` e mensagem exata) e usuário inexistente (`404 USER_NOT_FOUND`).

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 50 | 338 |
| frontend | 28 | 126 |
| **Total** | **80** | **479** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 479 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

Os avisos de build são os mesmos das fases anteriores: orçamento do bundle inicial do frontend, `@repo/utils` consumido como CommonJS e ausência de `outputs` para testes no Turborepo.

## 7. Arquivos alterados

Novos:

- `apps/backend/src/auth/application/ports/usuario-administrativo.port.ts`
- `apps/backend/src/auth/application/use-cases/solicitar-recuperacao-senha-administrativa.use-case.ts`
- `apps/backend/src/auth/infrastructure/adapters/typeorm-usuario-administrativo.adapter.ts`
- Specs correspondentes em `application/use-cases/` e `infrastructure/adapters/`
- `docs/refactor/fase-5-reset-administrativo.md`

Modificados:

- `apps/backend/src/auth/auth.module.ts`
- `apps/backend/src/auth/auth-characterization.integration.spec.ts`
- `apps/backend/src/users/users.controller.ts`
- `apps/backend/src/users/users.controller.spec.ts`
- `apps/backend/src/users/users.module.ts`
- `docs/refactor/fase-4-cadastro-roles.md` (nota de continuidade)

## 8. O que permanece fora do escopo

- Aposentadoria da fachada `AuthService`, que ainda concentra os métodos usados pelo controller e pela `LocalStrategy`.
- CRUD genérico, RBAC, schema SQLite e frontend.
- Regras de negócio e decisões de produto do Ticket Cultural.

> Nota: a fachada foi removida na [Fase 6](./fase-6-aposentadoria-auth-service.md).

## 9. Próximos passos

Aposentar a fachada `AuthService` é o próximo candidato natural: o controller e a `LocalStrategy` podem passar a depender diretamente dos casos de uso já extraídos. Cada incremento deve manter a caracterização HTTP como rede de segurança e repetir os quatro gates antes do commit.

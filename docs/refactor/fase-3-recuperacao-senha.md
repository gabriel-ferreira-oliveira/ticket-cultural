# Fase 3 — Extração da recuperação de senha para portas hexagonais

Data: 28/11/2026  
Branch: `refactor/hexagonal-architecture`  
Commit de partida: `fe9d3a7` (Fase 2)  
Repositório: `ticket-cultural`

## 1. Objetivo

Extrair os fluxos `POST /auth/forgot-password` e `POST /auth/reset-password` para `domain`, `application` e `infrastructure`, conforme o [ADR-003](../adr/003-layout-hexagonal-incremental.md), sem alterar rotas, status, payloads ou o formato `ApiErrorResponse`.

O fluxo administrativo `POST /users/:id/reset-password` permanece no legado nesta fatia. O `AuthService` continua como fachada temporária e o `RecoveryService` foi movido para `infrastructure`, mantendo os mesmos métodos e logs.

## 2. Estrutura criada

```text
apps/backend/src/auth/
  domain/
    usuario-recuperacao.ts
    errors/
      token-recuperacao-invalido.error.ts
  application/
    ports/
      usuario-recuperacao.port.ts
      token-recuperacao.port.ts
      email-recuperacao.port.ts
      gerador-hash-senha.port.ts
    use-cases/
      solicitar-recuperacao-senha.use-case.ts
      redefinir-senha.use-case.ts
  infrastructure/
    recovery.service.ts
    adapters/
      typeorm-usuario-recuperacao.adapter.ts
      mailer-email-recuperacao.adapter.ts
      bcrypt-gerador-hash-senha.adapter.ts
```

- `domain` contém o tipo mínimo de usuário para recuperação e o erro de token inválido, sem dependências de framework.
- `application` orquestra busca, geração/validação de token, envio de e-mail e atualização de senha apenas por portas.
- `infrastructure` adapta `UsersService`, `MailerService`, `bcrypt` e o token store em memória.
- `AuthModule` segue como composition root, ligando portas, adapters e casos de uso.

## 3. Fluxo após a extração

```text
POST /auth/forgot-password
  AuthController.forgotPassword
    AuthService.solicitarRecuperacao (fachada)
      SolicitarRecuperacaoSenha.executar
        UsuarioRecuperacaoPort -> TypeOrmUsuarioRecuperacaoAdapter -> UsersService.findByEmail
        TokenRecuperacaoPort -> RecoveryService.generateToken
        EmailRecuperacaoPort -> MailerEmailRecuperacaoAdapter -> MailerService.sendPasswordResetEmail
        (em falha de envio) TokenRecuperacaoPort.deleteToken

POST /auth/reset-password
  AuthController.resetPassword
    AuthService.redefinirSenha (fachada)
      RedefinirSenha.executar
        TokenRecuperacaoPort.validateToken
        UsuarioRecuperacaoPort -> UsersService.findByEmail
        GeradorHashSenhaPort -> BcryptGeradorHashSenhaAdapter -> bcrypt.hash
        UsuarioRecuperacaoPort -> UsersService.updatePassword
        TokenRecuperacaoPort.deleteToken
```

A ordem e as condições foram preservadas: o e-mail de entrada é usado para gerar o token (não o e-mail canônico do usuário), token inválido interrompe o fluxo antes da busca, usuário removido após token válido retorna sucesso sem consumir o token, e falha de atualização não consome o token.

## 4. Contratos preservados

| Caso | Comportamento |
|---|---|
| `forgot-password` com e-mail existente | `201` + mensagem genérica; token gerado e e-mail enviado |
| `forgot-password` com e-mail inexistente | `201` + mensagem genérica, sem gerar token |
| `forgot-password` com falha `EMAIL_SEND_FAILED` | Token removido, `warn` no controller e `201` genérico |
| `forgot-password` com erro inesperado | Erro propagado |
| `reset-password` com token inválido/expirado | `400 AUTH_INVALID_TOKEN` |
| `reset-password` com token válido | `201 { message: 'Senha redefinida com sucesso.' }`, senha atualizada e token consumido |
| `reset-password` com token válido e usuário inexistente | `201` de sucesso, sem consumir o token |
| `reset-password` com falha de atualização | Erro propagado, sem consumir o token |

O adapter de e-mail traduz apenas `EMAIL_SEND_FAILED` para `{ enviado: false, erro }`; os demais erros continuam sendo propagados. O mapeamento de `TokenRecuperacaoInvalidoError` para `BusinessException` com código `AUTH_INVALID_TOKEN` fica em `mapearErroDeAutenticacao`, mantendo o formato de erro na borda HTTP.

## 5. Testes

Novos testes unitários:

| Arquivo | Casos |
|---|---:|
| `application/use-cases/solicitar-recuperacao-senha.use-case.spec.ts` | 4 |
| `application/use-cases/redefinir-senha.use-case.spec.ts` | 4 |
| `infrastructure/adapters/typeorm-usuario-recuperacao.adapter.spec.ts` | 3 |
| `infrastructure/adapters/mailer-email-recuperacao.adapter.spec.ts` | 3 |
| `infrastructure/adapters/bcrypt-gerador-hash-senha.adapter.spec.ts` | 1 |
| `infrastructure/recovery.service.spec.ts` | 4 |
| `infrastructure/mappers/auth-error.mapper.spec.ts` | 4 |

O `auth.service.spec.ts` foi reescrito para cobrir a delegação dos quatro métodos da fachada e o mapeamento dos erros de domínio. O `auth.controller.spec.ts` cobre validação, resposta genérica, falha de mailer e reset. A caracterização HTTP ganhou um caso de reset bem-sucedido que verifica login com a nova senha e a reutilização do token retornando `400 AUTH_INVALID_TOKEN`.

### Contagem final

| Pacote | Suítes/arquivos | Testes |
|---|---:|---:|
| `@repo/utils` | 2 | 15 |
| backend | 44 | 317 |
| frontend | 28 | 126 |
| **Total** | **74** | **458** |

## 6. Quality gates

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint sem `--fix` | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 458 testes passando |
| Build | `pnpm build` | 3 tarefas com sucesso |

Os avisos de build são os mesmos das fases anteriores: orçamento do bundle inicial do frontend, `@repo/utils` consumido como CommonJS e ausência de `outputs` para testes no Turborepo.

## 7. Arquivos alterados

Novos:

- `apps/backend/src/auth/domain/usuario-recuperacao.ts`
- `apps/backend/src/auth/domain/errors/token-recuperacao-invalido.error.ts`
- `apps/backend/src/auth/application/ports/{usuario-recuperacao,token-recuperacao,email-recuperacao,gerador-hash-senha}.port.ts`
- `apps/backend/src/auth/application/use-cases/{solicitar-recuperacao-senha,redefinir-senha}.use-case.ts`
- `apps/backend/src/auth/infrastructure/adapters/{typeorm-usuario-recuperacao,mailer-email-recuperacao,bcrypt-gerador-hash-senha}.adapter.ts`
- Specs correspondentes em `application/` e `infrastructure/`
- `docs/refactor/fase-3-recuperacao-senha.md`

Movido:

- `apps/backend/src/auth/recovery.service.ts` → `apps/backend/src/auth/infrastructure/recovery.service.ts`

Modificados:

- `apps/backend/src/auth/auth.service.ts`
- `apps/backend/src/auth/auth.service.spec.ts`
- `apps/backend/src/auth/auth.module.ts`
- `apps/backend/src/auth/auth.controller.ts`
- `apps/backend/src/auth/auth.controller.spec.ts`
- `apps/backend/src/auth/auth-characterization.integration.spec.ts`
- `apps/backend/src/auth/infrastructure/mappers/auth-error.mapper.ts`
- `apps/backend/src/auth/infrastructure/mappers/auth-error.mapper.spec.ts`
- `apps/backend/src/users/users.controller.ts`
- `apps/backend/src/users/users.controller.spec.ts`

## 8. O que permanece fora do escopo

- Fluxo administrativo `POST /users/:id/reset-password`, que continua usando `UsersService` + `RecoveryService` + `MailerService`.
- `register` e `me/roles`.
- CRUD genérico, RBAC, schema SQLite e frontend.
- Regras de negócio e decisões de produto do Ticket Cultural.

> Nota: `register` e `me/roles` foram migrados na [Fase 4](./fase-4-cadastro-roles.md).

## 9. Próximos passos

Migrar um fluxo por vez, mantendo a caracterização HTTP como rede de segurança. Candidatos naturais são `register`/`me/roles` e o fluxo administrativo de reset de senha, reutilizando as portas já criadas. Cada incremento deve repetir os quatro gates antes do commit.

# Integração: troca de senha inicial

## Estado atual

O cadastro administrativo cria Funcionários com `exigeTrocaSenha: true` e Administradores com `exigeTrocaSenha: false`. O seed segue a mesma regra para o Administrador inicial. O `UsuarioMapper` grava o valor inverso em `senhaTrocada`:

| Domínio: `exigeTrocaSenha` | Persistência: `senhaTrocada` | Significado |
| --- | --- | --- |
| `true` | `false` | A troca inicial ainda é necessária. |
| `false` | `true` | A troca inicial foi concluída. |

Além disso, `senhaProvisoria` representa uma senha temporária definida pelo Administrador. Ela força a troca no próximo login, inclusive quando o alvo é outro Administrador.

## Regra de login

O login calcula a pendência no servidor:

```text
exigeAlteracaoSenha = senhaProvisoria || (!senhaTrocada && perfil !== Administrador)
```

O `JwtAuthGuard` bloqueia todas as rotas autenticadas com pendência, exceto `POST /auth/change-password-first-access` e `POST /auth/logout`. A troca bem-sucedida:

1. persiste o novo hash;
2. define `senhaTrocada: true` e `senhaProvisoria: false`;
3. devolve um novo JWT com `exigeAlteracaoSenha: false`;
4. libera a navegação para a tela inicial.

## Recuperação de senha

A recuperação usa código de 6 dígitos, com validade de 5 minutos e até 5 tentativas. O código é armazenado como hash em `recuperacao_senha`, e o fluxo é:

1. `POST /auth/forgot-password` — resposta neutra e envio do código quando o e-mail existe;
2. `POST /auth/verify-recovery-code` — validação do código;
3. `POST /auth/reset-password` — `{ email, codigo, novaSenha, confirmarNovaSenha }`.

O reset administrativo não envia link: o Administrador define uma senha temporária em `POST /users/:id/reset-password` e o usuário troca no próximo login.

## Observações

- O modo de demonstração não substitui a restrição de acesso no backend.
- A sessão continua com JWT stateless de 60 minutos; a troca devolve um token novo, e a sessão antiga expira no prazo do ADR-005.
- O `LogAcesso` registra sucesso, falha, bloqueio, conta inativa, logout e expiração de sessão.

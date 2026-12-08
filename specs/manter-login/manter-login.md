# Manter Login — especificação de correção

## Objetivo

Alinhar o fluxo de autenticação do Ticket Cultural ao `RF001` e ao `CU01`, corrigindo as divergências encontradas na validação.

## Decisões de negócio

- **Administradores são isentos da troca obrigatória da senha inicial** (seed e cadastro administrativo).
- **Senha temporária definida por um Administrador sempre exige troca no próximo login**, inclusive quando o alvo é outro Administrador.
- A recuperação de senha segue o `CU01`: código de 6 dígitos, validade de 5 minutos, no máximo 5 tentativas, mensagem neutra e nova senha com confirmação.
- A política de senha é única: mínimo de 8 caracteres, com maiúscula, minúscula, número e caractere especial; a nova senha deve ser diferente da anterior.
- Após a troca inicial, o usuário recebe um novo JWT e conclui o acesso na tela inicial, sem novo login.
- Após 5 falhas consecutivas de login, a conta fica bloqueada por 10 minutos; o sucesso zera o contador.
- Logout exige confirmação e é registrado em `LogAcesso`.
- Token expirado ou ausente redireciona para `/login`, limpando o estado local.

## Modelo de dados

### Usuario

- `isSenhaTrocada` (existente): indica se a senha atual já foi definida pelo usuário.
- `isSenhaProvisoria` (novo): indica senha temporária definida por Administrador; força troca mesmo para Administrador.
- `tentativas_falhas` (novo): contador de falhas consecutivas.
- `bloqueado_ate` (novo): instante limite do bloqueio temporário.

Regra de pendência:

```text
exigeAlteracaoSenha = isSenhaProvisoria || (!isSenhaTrocada && perfil !== Administrador)
```

### LogAcesso

Registro append-only com: `id`, `usuarioId` (opcional), `email`, `evento`, `origem` (IP), `userAgent`, `createdAt`.

Eventos: `LOGIN_SUCESSO`, `LOGIN_FALHA`, `LOGIN_BLOQUEADO`, `LOGIN_INATIVO`, `LOGOUT`, `SESSAO_EXPIRADA`.

### RecuperacaoSenha

Registro com: `id`, `usuarioId`, `codigoHash`, `expiraEm`, `tentativas`, `usadoEm`, `createdAt`.

## Contratos HTTP

- `POST /auth/login`: mantém o contrato, acrescentando o bloqueio temporário.
- `POST /auth/change-password-first-access`: retorna `{ message, access_token, exigeAlteracaoSenha: false }`.
- `POST /auth/logout`: registra a saída e retorna 204.
- `POST /auth/forgot-password`: resposta neutra; envia código de 6 dígitos.
- `POST /auth/verify-recovery-code`: valida o código e informa validade/tentativas restantes.
- `POST /auth/reset-password`: recebe `{ email, codigo, novaSenha, confirmarNovaSenha }`.
- `POST /users/:id/reset-password`: recebe `{ novaSenha }`; define senha temporária e marca troca obrigatória.

## Critérios de aceite

- Admin inicial e admins cadastrados entram sem tela de troca.
- Funcionário novo é obrigado a trocar a senha; senha fraca é rejeitada no frontend e no backend.
- Admin que define senha temporária para qualquer usuário faz com que o alvo troque no próximo login.
- Token com pendência não acessa nenhuma API além da troca e do logout.
- Cinco falhas consecutivas bloqueiam a conta por 10 minutos; sucesso zera; eventos são registrados.
- Recuperação por código atende aos limites e mensagens do CU01.
- Logout pede confirmação, registra o evento e volta para `/login`.
- Token expirado/401 limpa a sessão e redireciona para `/login`.
- Todos os formulários de senha oferecem visualizar/ocultar.
- Testes unitários, de integração e de frontend passam; build, lint e typecheck limpos.

## Fora de escopo

- Consulta visual completa de `LogAcesso` (a gravação e o endpoint administrativo mínimo entram; a tela pode ser evoluída em RNF08).
- Job automatizado de retenção de logs; será documentado como tarefa operacional.

# ADR-013: Isenção da troca de senha inicial para Administradores

## Status

Aceito em 08/12/2026.

## Contexto

O RF001.06 e o RF007 determinavam que todo usuário recém-cadastrado, incluindo o Administrador inicial, trocasse a senha no primeiro acesso. A operação do Ticket Cultural definiu que Administradores não devem ser submetidos a essa troca obrigatória na criação da conta: as credenciais iniciais são definidas por configuração de instalação ou por outro Administrador e são consideradas definitivas para o perfil.

Ao mesmo tempo, o reset administrativo de senha pode definir uma senha temporária para qualquer usuário. Essa senha precisa ser trocada no primeiro login, inclusive quando o alvo é outro Administrador; caso contrário, a senha temporária perderia o propósito e permaneceria válida indefinidamente.

## Decisão

1. Administradores recém-cadastrados — incluindo o Administrador inicial criado pelo seed — são isentos da troca obrigatória da senha inicial.
2. Funcionários recém-cadastrados continuam obrigados a trocar a senha inicial no primeiro acesso.
3. Qualquer usuário, inclusive Administrador, que receba uma senha temporária definida por um Administrador deve trocá-la no primeiro login.
4. A distinção é representada por `senhaProvisoria` na entidade `Usuario`: a senha inicial de Administrador não é provisória; a senha definida pelo reset administrativo é.
5. O login calcula a pendência como `senhaProvisoria || (!senhaTrocada && perfil !== Administrador)`.
6. A troca de senha remove a pendência e devolve um novo JWT; a sessão antiga continua sujeita à expiração absoluta de 60 minutos do ADR-005.

## Alternativas consideradas

- **Manter a troca obrigatória para Administradores:** rejeitada pela decisão de operação; as credenciais iniciais são controladas pela instalação.
- **Isentar Administradores também da senha temporária:** rejeitada. A senha temporária é um mecanismo de recuperação administrativa e deve ser de uso único.
- **Não distinguir os dois casos e usar apenas `senhaTrocada`:** rejeitada porque exigiria migração de dados para todos os Administradores existentes e não permitiria forçar a troca de uma senha temporária de Administrador.

## Consequências

- Administradores podem manter a senha inicial definida na instalação ou no cadastro.
- A senha temporária definida pelo Administrador sempre força a troca no próximo login, independentemente do perfil.
- Um Administrador rebaixado a Funcionário com `senhaTrocada=false` passa a ser tratado como Funcionário e deverá trocar a senha no próximo login; se já tiver senha definitiva, não.
- O seed e o cadastro administrativo precisam gravar `senhaProvisoria=false` para Administradores e `true` para Funcionários.
- A decisão altera o RF001.06, o RF002.01, o CU01, o CU02, o RF007 e a rastreabilidade; o teste de integração deve cobrir Administrador, Funcionário e reset administrativo.

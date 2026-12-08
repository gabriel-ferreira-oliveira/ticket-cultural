# Integração: troca de senha inicial

## Estado preparado

O cadastro administrativo cria todos os novos usuários com `exigeTrocaSenha: true`. O seed também usa essa condição no administrador inicial. O `UsuarioMapper` grava o valor inverso na propriedade `senhaTrocada` da entidade `UsuarioOrmEntity`, mapeada atualmente para a coluna `isSenhaTrocada`:

| Domínio: `exigeTrocaSenha` | Persistência: `senhaTrocada` | Significado |
| --- | --- | --- |
| `true` | `false` | A troca inicial ainda é necessária. |
| `false` | `true` | A troca inicial foi concluída. |

O adapter de recuperação grava o novo hash e define `senhaTrocada: true` quando `atualizarSenha` é chamado. Os nomes e tipos finais de colunas devem ser alinhados com o schema do grupo antes de criar migrations.

## Trabalho para integrar ao login

O login atual **ainda não lê nem impõe** essa condição. O colega responsável pelo login deverá:

1. Após validar credenciais, obter o estado atual de `senhaTrocada` no servidor e convertê-lo para `exigeTrocaSenha` no contrato de aplicação. Não enviar senha ou hash ao cliente.
2. Se a troca for necessária, restringir o acesso às demais operações no servidor e permitir apenas o fluxo adequado para trocar a senha e encerrar a sessão. Definir com a equipe como será representada essa sessão restrita, inclusive expiração e proteção dos endpoints.
3. Encaminhar o usuário à tela de troca e validar a nova senha conforme a política do sistema. Após a troca bem-sucedida, persistir o hash e `senhaTrocada: true` de forma consistente e somente então liberar o acesso normal.
4. Integrar a recuperação por e-mail com o fluxo do colega e verificar o comportamento em falha, expiração e uso repetido do código. A implementação atual de recuperação usa token; os requisitos finais de código e tempo precisam ser conciliados com o trabalho do colega.
5. Testar novos usuários de ambos os perfis e o administrador inicial: senha provisória, acesso restrito, troca bem-sucedida, falha na troca e login posterior. Validar também a persistência no PostgreSQL após a definição das tabelas.

O modo de demonstração atual não aplica essa regra. A configuração do indicador não substitui a restrição de acesso no backend.

# Análise do schema enviado

## Decisões posteriores e implementação

As decisões do desenvolvedor substituem as pendências da análise histórica abaixo. A migration `1797000000005-IntegrarSchemaEventos` prepara `evento`, `cancelamento_evento`, `ingresso`, `cancelamento_ingresso` e `dependente_ingresso`, nessa ordem de dependência; usa UUID v4 para os novos identificadores, `timestamp` para horários de evento e chaves estrangeiras com exclusão restrita. As tabelas `assentos` e `bloqueios_assento` já existentes permanecem no formato do projeto, com UUID. `Pessoa`, `Funcionario` e `Usuario` mantêm os identificadores e nomes existentes. São adicionadas a `Usuario` as três colunas de autenticação do esquema recebido; sua utilização pelo login não foi implementada aqui.

O vínculo de dependente recebe a tabela `dependente_de_espectador`, preenchida a partir dos registros existentes. Como o serviço atual usa as colunas diretas de `dependente`, uma função e um gatilho sincronizam seus novos vínculos e alterações de parentesco com a tabela intermediária. Essa é uma etapa de compatibilidade: o serviço ainda precisa ser adaptado para ler e gravar a tabela intermediária como fonte de verdade e remover a duplicidade. O gatilho não sincroniza alterações feitas diretamente na tabela intermediária de volta para `dependente`.

O log de auditoria mantém a estrutura atual. A alteração futura para a estrutura proposta pelo esquema permanece pendente. A migration altera para exclusão restrita as chaves estrangeiras históricas em cascata das tabelas do projeto identificadas na análise; sua reversão mantém as restrições, sem recriar exclusão em cascata. O desenvolvedor informou que não há dados de produção; a migration histórica que recria colunas permanece documentada abaixo. Dados locais ainda devem ser preservados ou guardados antes de ações destrutivas.

A execução completa ainda precisa ser validada em PostgreSQL isolado, incluindo o gatilho, as chaves históricas e as operações do serviço após a mudança. As tabelas novas são apenas estruturas de banco: os módulos de evento e ingresso ainda não estão integrados a elas.

## Escopo e estado

O SQL recebido descreve um schema proposto para o sistema. A branch já contém migrations e código para usuários, assentos, espectadores e dependentes. O SQL não pode ser executado literalmente: há erros de sintaxe, referências a tabelas com nomes divergentes e chaves de tipos incompatíveis.

Foram preparadas migrations aditivas para os catálogos `organizador`, `categoria`, `necessidade`, `tipo_assento`, `entidade`, `acao`, `entidade_acao`, `tipo_token` e para `token`, com referência à tabela `"Usuario"` já existente. Essas tabelas não estão ligadas automaticamente aos serviços existentes. `categoria` é distinta de `categorias`, herdada do projeto anterior. `tipo_assento` é distinta do campo textual de `assentos` e `necessidade` é distinta do catálogo `tipo_deficiencia` já criado para dependentes.

Foi adicionada uma migration anterior às demais para preparar a extensão `uuid-ossp`: as duas primeiras migrations de dashboard usam `uuid_generate_v4()` antes da migration inicial que cria essa extensão. A migration é idempotente e sua reversão preserva a extensão. A execução em PostgreSQL real não foi verificada nesta análise. O backend está configurado para executar migrations automaticamente ao iniciar fora do ambiente de teste; revisar os arquivos e o destino do banco antes de iniciar a aplicação.

## Divergências identificadas

1. `pessoa.id_pessoa` aparece como UUID, mas as chaves de `espectador` e `funcionario` são inteiras. A tabela atual `"Pessoa"` usa inteiro; `"Funcionario"` e `"Usuario"` também usam IDs inteiros. Os nomes citados pelo SQL sem aspas são minúsculos no PostgreSQL e não representam essas tabelas de nomes mistos.
2. `evento.id_evento` é inteiro, mas `cancelamento_evento.id_evento` e `ingresso.id_evento` são UUID. `ingresso` referencia `eventos`, enquanto a tabela declarada se chama `evento`.
3. `assento.id_assento` é inteiro, mas `bloqueios_assento.id_assento` é UUID. O projeto já usa `assentos.id` UUID e `bloqueios_assento.assentoId` UUID; substituir essas estruturas afetaria o módulo existente.
4. `dependente` e `dependente_de_espectador` propõem um relacionamento por tabela intermediária e `necessidade`, enquanto a implementação atual usa uma FK direta ao espectador e um tipo opcional em `tipo_deficiencia`, com nome, nascimento, parentesco, indicação de deficiência e exclusão lógica. O ajuste exige migração de dados e adaptação do backend.
5. `log_auditoria` já existe com outras colunas e é usado pelo código. `entidade`, `acao` e `entidade_acao` foram criadas como catálogos novos, mas o log existente não foi substituído nem ligado a elas.
6. `perfis` e `"Usuario"` já são criados pelas migrations atuais. O SQL recebido inclui `isSenhaProvisoria`, `tentativas_falhas` e `bloqueado_ate`, ausentes das migrations PostgreSQL atuais; elas não foram adicionadas sem alinhamento com a branch responsável pela autenticação.
7. Os campos de horário de evento foram declarados como `DATE`, tipo que não armazena horário. Há também erros de SQL: vírgula ausente, sintaxe de `FOREIGN KEY`, `NULLABLE`, vírgulas finais e `gen_random_uuuid()`.
8. `entidade_acao`, `token` e os demais catálogos novos não usam exclusão em cascata. O schema legado já contém algumas cascatas em outras tabelas; elas não foram alteradas por esta entrega.
9. O SQL cria `token` antes de `tipo_token` e `cancelamento_evento` e `ingresso` antes de `Usuario`, embora use referências a essas tabelas. O PostgreSQL exige que as tabelas referenciadas já existam ao criar as chaves estrangeiras. As migrations existentes criam `tipo_token` antes de `token` e usam o nome real `"Usuario"`.
10. A migration histórica `AddUsuarioPessoaFuncionario1796615743067` remove e recria colunas, inclusive identificadores e `usuarioId` de bloqueios. Não é uma conversão segura para bancos com dados: pode descartar valores ou falhar ao criar colunas obrigatórias. A migração de bases já populadas exige um plano específico.
11. `dependente_ingresso` usa `gen_random_uuuid()` com três letras `u`; a função é `gen_random_uuid()`. A declaração de `entidade`, `acao` e `entidade_acao` contém vírgulas finais inválidas.

## Pendente de definição

- Resolver os tipos e nomes de Pessoa, evento e assento sem quebrar referências existentes.
- Definir como migrar a estrutura de dependentes e sua relação com `necessidade`, preservando os dados e as regras de proteção já implementadas.
- Definir a convergência de auditoria e autenticação com as branches responsáveis.
- Construir as migrations restantes a partir dessas decisões e validá-las em PostgreSQL de teste isolado. A reversão das novas migrations remove suas tabelas e dados.

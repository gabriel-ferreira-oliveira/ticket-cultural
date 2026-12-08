# Análise do schema enviado

## Escopo e estado

O SQL recebido descreve um schema proposto para o sistema. A branch já contém migrations e código para usuários, assentos, espectadores e dependentes. O SQL não pode ser executado literalmente: há erros de sintaxe, referências a tabelas com nomes divergentes e chaves de tipos incompatíveis.

Foram preparadas migrations aditivas para os catálogos `organizador`, `categoria`, `necessidade`, `tipo_assento`, `entidade`, `acao`, `entidade_acao`, `tipo_token` e para `token`, com referência à tabela `"Usuario"` já existente. Essas tabelas não estão ligadas automaticamente aos serviços existentes. `categoria` é distinta de `categorias`, herdada do projeto anterior. `tipo_assento` é distinta do campo textual de `assentos` e `necessidade` é distinta do catálogo `tipo_deficiencia` já criado para dependentes.

Uma migration anterior às demais prepara a extensão `uuid-ossp`: as duas primeiras migrations de dashboard usam `uuid_generate_v4()` antes da migration inicial que cria essa extensão. As migrations não foram aplicadas nem verificadas em banco real. O backend está configurado para executar migrations automaticamente ao iniciar fora do ambiente de teste; revisar os arquivos e o destino do banco antes de iniciar a aplicação.

## Divergências identificadas

1. `pessoa.id_pessoa` aparece como UUID, mas as chaves de `espectador` e `funcionario` são inteiras. A tabela atual `"Pessoa"` usa inteiro; `"Funcionario"` e `"Usuario"` também usam IDs inteiros. Os nomes citados pelo SQL sem aspas são minúsculos no PostgreSQL e não representam essas tabelas de nomes mistos.
2. `evento.id_evento` é inteiro, mas `cancelamento_evento.id_evento` e `ingresso.id_evento` são UUID. `ingresso` referencia `eventos`, enquanto a tabela declarada se chama `evento`.
3. `assento.id_assento` é inteiro, mas `bloqueios_assento.id_assento` é UUID. O projeto já usa `assentos.id` UUID e `bloqueios_assento.assentoId` UUID; substituir essas estruturas afetaria o módulo existente.
4. `dependente` e `dependente_de_espectador` propõem um relacionamento por tabela intermediária e `necessidade`, enquanto a implementação atual usa uma FK direta ao espectador e um tipo opcional em `tipo_deficiencia`, com nome, nascimento, parentesco, indicação de deficiência e exclusão lógica. O ajuste exige migração de dados e adaptação do backend.
5. `log_auditoria` já existe com outras colunas e é usado pelo código. `entidade`, `acao` e `entidade_acao` foram criadas como catálogos novos, mas o log existente não foi substituído nem ligado a elas.
6. `perfis` e `"Usuario"` já são criados pelas migrations atuais. O schema recebido também inclui colunas de autenticação que precisam ser confrontadas com a branch responsável por login; não foram adicionadas por inferência.
7. Os campos de horário de evento foram declarados como `DATE`, tipo que não armazena horário. Há também erros de SQL: vírgula ausente, sintaxe de `FOREIGN KEY`, `NULLABLE`, vírgulas finais e `gen_random_uuuid()`.
8. `entidade_acao`, `token` e os demais catálogos novos não usam exclusão em cascata. O schema legado já contém algumas cascatas em outras tabelas; elas não foram alteradas por esta entrega.

## Pendente de definição

- Resolver os tipos e nomes de Pessoa, evento e assento sem quebrar referências existentes.
- Definir como migrar a estrutura de dependentes e sua relação com `necessidade`, preservando os dados e as regras de proteção já implementadas.
- Definir a convergência de auditoria e autenticação com as branches responsáveis.
- Construir as migrations restantes a partir dessas decisões e validá-las em PostgreSQL de teste isolado. A reversão das novas migrations remove suas tabelas e dados.

# Relatório — backend de espectador (RF008)

## Dependentes — atualização de implementação

- Titulares podem receber de zero a quatro dependentes no `POST /espectadores` por meio do campo `dependentes`; a gravação ocorre na mesma transação da criação do titular. O erro de um dependente deve desfazer a operação inteira. A integração transacional ainda precisa ser verificada com PostgreSQL real.
- Para titular já cadastrado: `POST` e `GET /espectadores/:espectadorId/dependentes`, `PATCH /espectadores/:espectadorId/dependentes/:id` e `DELETE /espectadores/:espectadorId/dependentes/:id?version=...`. A edição e exclusão usam versão; a exclusão é lógica. Criar, editar e remover usam `espectadores:editar`; listar usa `espectadores:buscar`.
- Cada dependente possui nome, nascimento, parentesco, indicação de deficiência e um tipo opcional. Não possui CPF. A idade deve ser inferior a 18 anos no cadastro ou na alteração da data, considerando o dia civil de São Paulo. A regra para 29 de fevereiro considera a data de aniversário em 1º de março em anos não bissextos; validar essa interpretação com a equipe. Maior de idade é recusado e deve realizar cadastro próprio como titular.
- A nova migration cria `dependente` e `tipo_deficiencia`, com valores iniciais Visual, Auditiva, Física, Intelectual, Múltipla e Outra. `GET /tipos-deficiencia` fornece o catálogo a quem pode cadastrar espectadores. O MER foi interpretado como até um tipo por dependente; confirme a cardinalidade se for necessário informar mais de um tipo.
- O banco possui FK para o titular e para o catálogo, sem `ON DELETE CASCADE`. A contagem de dependentes ativos acontece após bloqueio de escrita da linha do titular; o quinto cadastro é recusado. O bloqueio e o rollback ainda não foram verificados com PostgreSQL real.
- Funcionário pode informar dados de deficiência na criação, mas as respostas omitem a indicação e o tipo e a edição desses campos exige `global:dados-sensiveis`. O filtro de erros HTTP de persistência não devolve nem registra o conteúdo de falhas SQL; o logger interno do TypeORM e demais pontos de auditoria ainda precisam de revisão para garantir ausência de dados sensíveis em qualquer falha.
- O MER conceitual apresenta Dependente como especialização de Pessoa. Como a tabela `"Pessoa"` atual exige CPF e a orientação é preservá-la, os dados do dependente foram armazenados em tabela própria vinculada ao espectador. A coluna preexistente `espectador.id_tipo_deficiencia` ainda não tem FK ao novo catálogo; foi preservada sem alteração e deve ser reconciliada com a equipe antes de ser utilizada.
- A migration `1797000000001-CreateDependente` ainda não foi executada. Sua reversão elimina dependentes e o catálogo, incluindo seus dados. Não executar o `down` em banco com dados a preservar.
- Verificação focada: 14 suítes e 49 testes passaram, e o typecheck do backend passou. Os testes cobrem regras de idade, limite, DTOs, proteção de campos, rotas, criação vinculada, metadados TypeORM e SQL da migration com mocks; não substituem teste com banco real. O Docker estava inacessível nesta verificação.

## Estado atual

**CRUD implementado; validação com PostgreSQL e auditoria ainda pendentes.** A branch é `feature/espectador`. O serviço usa o CRUD genérico autorizado pelo usuário.

## Atualização — CRUD e ViaCEP

- `POST /espectadores`, `PATCH /espectadores/:id`, `GET /espectadores/busca?q=...`, `GET /espectadores/:id`, `GET /espectadores` e `DELETE /espectadores/:id?version=...` estão registrados. As operações usam as permissões RF007 definidas para cadastro, edição, busca, listagem e desabilitação; a listagem e a desabilitação são restritas ao administrador.
- O serviço genérico grava Pessoa e Espectador na mesma transação, exclui logicamente o espectador e usa versão no update/delete. A consulta retorna CPF mascarado. O detalhe para edição retorna dados cadastrais; o campo de deficiência não é selecionado.
- CPF é normalizado e consultado na tabela Pessoa; e-mail é normalizado e verificado em espectadores, inclusive inativos. A regra de CPF consulta todas as pessoas, portanto impede cadastrar espectador com CPF já cadastrado como usuário; a reutilização da Pessoa existente deverá ser definida pela equipe. Atualização ignora o próprio registro. Alteração de CPF exige a role administrativa de dados sensíveis.
- Assim como no módulo de usuário, a verificação de CPF é feita em aplicação. **Ela não garante unicidade entre processos simultâneos** porque a tabela Pessoa não tem índice único de CPF. A constraint do e-mail cobre a string armazenada, mas não cria unicidade case-insensitive para escritas externas que não usem a normalização. A decisão de garantir essas regras no banco segue pendente para não modificar a tabela compartilhada sem avaliar dados existentes.
- Cadastro consulta ViaCEP e preenche endereço e bairro quando não informados; edição consulta quando o CEP muda. Dados informados têm prioridade e campos retornados vazios são tratados. Falha na consulta impede gravação. A integração temporária na tela de usuários foi removida a pedido do usuário; o serviço permanece reutilizável.
- A migration foi criada, mas **não aplicada nem validada em PostgreSQL**. Auditoria de espectador, proteção fina de dados sensíveis e definição do schema de deficiência permanecem pendentes. O validador de e-mail segue o padrão de usuário, sem alegação de conformidade integral com a RFC 5322.
- Verificação após o CRUD: typecheck do backend e 7 suítes com 26 testes focados passaram; incluem testes simulados de criação, edição, CPF e e-mail duplicados, falha do ViaCEP, metadados de permissão e migration. A tela de usuários, após a retirada da integração de CEP, passou em 14 testes. Não houve teste HTTP integrado, concorrência entre processos ou execução da migration em banco PostgreSQL.

## Registro anterior (substituído pela atualização acima)

- A migration referencia `"Pessoa"` com chave inteira sem qualquer cláusula `ON DELETE CASCADE`. A exclusão física de uma pessoa referenciada fica sujeita à restrição padrão do banco. A migration ainda não foi aplicada.
- `EspectadorEntity` foi registrada na configuração PostgreSQL com UUID próprio e relacionamento com a entidade Pessoa existente. O CRUD, DTOs, rotas, sincronização de dados e validação de unicidade ainda não foram implementados.
- A matriz RF007 foi ajustada: funcionário pode cadastrar, editar e buscar espectadores; listar e desabilitar são operações de administrador. Essas regras ainda precisam ser associadas e verificadas nos endpoints de espectador, que não existem.
- O backend possui serviço compartilhado `ViaCepService` e rota autenticada `GET /cep/:cep`; o formulário de usuário consulta no campo CEP e preenche logradouro e bairro. A consulta protege contra resposta atrasada e não sobrescreve campos editados durante a requisição. No formulário de espectador, ainda inexistente, a integração está pendente.
- O ViaCEP pode retornar logradouro ou bairro vazios para alguns CEPs; o formulário mantém os valores existentes nesses casos, permitindo preenchimento manual. A consulta apenas retorna logradouro, não número ou complemento; esses dados precisam ser adicionados pelo usuário.
- Os testes simulam ViaCEP e não verificam rede real. A migration foi testada com QueryRunner simulado, não com PostgreSQL. Auditoria e demais pendências anteriores continuam em aberto.
- Verificação desta atualização: 5 suítes e 14 testes de backend passaram; no frontend, 17 testes focados da tela de usuário passaram. O typecheck do backend passou. Ainda não há teste de ponta a ponta nem com banco real.
- As decisões que precisam de validação estão em `specs/plan/rf008-espectador-pendencias.md`.

## Trabalho inicial

- Criados validadores puros de CPF, e-mail, CEP e telefone, com `EspectadorValidacaoError` independente do NestJS.
- Criados `CepConsultaPort` e `preencherBairro`: a função normaliza o CEP, consulta uma implementação intercambiável e propaga falhas. Ela ainda não está ligada ao cadastro ou à edição de espectador.
- Criada a migration `1797000000000-CreateEspectador.ts`. Ela cria somente `espectador`, com UUID próprio e `id_pessoa` inteiro, único e obrigatório, referenciando `"Pessoa"("id_pessoa")`, já existente. Nenhuma coluna ou tabela de Pessoa é criada, alterada ou removida. O `down` remove somente a tabela `espectador`.
- A tabela de espectador inclui campos de versão, datas, exclusão lógica e último usuário para o CRUD genérico. `id_tipo_deficiencia` é opcional e não possui chave estrangeira, pois o catálogo não foi definido.

## Verificações

- As 3 suítes e 9 testes focados passaram no Jest. Os testes da migration verificam o SQL e a reversão com `QueryRunner` simulado; **não comprovam execução em PostgreSQL**.
- O typecheck do backend passou após compilar `packages/utils`, cujas declarações estavam desatualizadas. Não foram executados testes HTTP, lint ou testes em banco real; o daemon do Docker estava inacessível.
- A migration ainda não foi aplicada. A reversão elimina a tabela de espectador e seus dados; não deve ser usada em banco com dados que precisem ser preservados.

## Decisões e pendências

1. **Pessoa existente:** a tabela `"Pessoa"` usa chave inteira; apenas `espectador` usa UUID. O relacionamento é um para um, pois `id_pessoa` é único em espectador. As entidades TypeORM e as operações transacionais de criação e edição das duas tabelas ainda precisam ser implementadas.
2. **Exclusão:** a chave estrangeira não usa exclusão em cascata, conforme instrução posterior. A exclusão lógica prevista para o CRUD ainda não foi implementada.
3. **Unicidade:** o e-mail é único inclusive após exclusão lógica. A tabela `"Pessoa"` existente não possui constraint de unicidade de CPF; os validadores atuais não garantem unicidade sob concorrência. O plano anterior previa garantia no PostgreSQL, ainda pendente de decisão e implementação sem quebrar a estrutura existente.
4. **Obrigatoriedade:** a Pessoa existente exige CEP, telefone, endereço e bairro não nulos, diferentemente do primeiro SQL de referência, que os permitia nulos. Não houve alteração na tabela existente.
5. **RFC 5322:** conformidade integral não foi comprovada. O validador rejeita `"nome com espaço"@example.com`, formato com parte local entre aspas previsto na norma, e aceita indevidamente `nome..sobrenome@example.com`. Os testes registram esses comportamentos. A [RFC 5322, seções 3.2 e 3.4](https://www.rfc-editor.org/rfc/rfc5322.html), também inclui comentários e formas obsoletas. A conversão de todo o endereço para minúsculas precisa ser revista, pois a parte local é interpretada pelo domínio de destino.
6. **Segurança e auditoria:** autorização fina, mascaramento, auditoria transacional e sanitização permanecem pendentes. O módulo não deve ser considerado pronto para uso antes dessas garantias.
7. **CEP:** o ViaCEP está integrado ao formulário de usuário; a conexão ao cadastro e à edição de espectador continua pendente.
8. **Fora de escopo:** critérios de elegibilidade de assentos, dependentes e ingressos não foram implementados.

## Restante

Implementar entidades TypeORM, DTOs, configuração, serviço e controller com CRUD genérico, sincronização transacional com Pessoa, módulo, busca e exclusão lógica; conectar o serviço de CEP; implementar e comprovar a política de e-mail solicitada; tratar conflitos; e testar operações e migration em PostgreSQL isolado. Atualizar permissões e concluir as pendências de segurança antes de disponibilizar os endpoints.

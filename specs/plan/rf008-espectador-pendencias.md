# Pendências de validação — RF008

- **E-mail:** definir e comprovar a conformidade integral com a RFC 5322; o validador atual possui limitações documentadas no relatório. A exigência de revisão não impede avançar com as demais etapas.
- **Necessidade e deficiência:** foi criado catálogo inicial de `tipo_deficiencia` para dependentes, com um tipo opcional conforme interpretação do MER. Validar catálogo e cardinalidade, schema da tabela `necessidade` e relacionamento da coluna preexistente `espectador.id_tipo_deficiencia`, ainda sem chave estrangeira.
- **Unicidade de CPF:** definir garantia de banco compatível com os dados atuais de `"Pessoa"`, incluindo normalização e concorrência. Os validadores existentes verificam apenas o formato e não garantem unicidade.
- **Integração ViaCEP:** integrar ao fluxo de espectador, validar dados vazios, número e complemento, falhas, disponibilidade e limites de uso com a equipe. O formulário de usuário já faz a consulta; não há teste com a API real neste ambiente.
- **Segurança:** concluir autorização de cada rota, mascaramento de dados sensíveis e auditoria sanitizada em transação antes de considerar o CRUD pronto.
- **Banco:** verificar a migration e concorrência em PostgreSQL de teste isolado. O `down` da migration remove a tabela de espectador e seus dados.
- **Dependentes:** confirmar a interpretação de idade para nascidos em 29 de fevereiro, a especialização conceitual de Pessoa diante da exigência de CPF na tabela existente, e verificar criação, edição, bloqueio e rollback em PostgreSQL real.
- **Ingressos e regras de acessibilidade:** continuam fora do escopo até definição posterior.

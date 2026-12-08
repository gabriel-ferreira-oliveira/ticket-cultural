# Research do Plano RF008 Backend

## RD-1 - Escopo sem dependentes

- **Decision:** incluir somente espectador titular nesta entrega.
- **Rationale:** a solicitacao exclui explicitamente dependentes.
- **Implementation boundary:** usar entididades/contratos de espectador escalaveis para futura associacao futura, mas nao criar entidade, migration, DTO ou use case de dependente.

## RD-2 - Identificador do espectador

- **Decision:** UUID via `BaseEntity`.
- **Rationale:** padrao mais recente do CRUD generico e das novas entidades, evitando compatibilidade com IDs inteiros da modelagem administrativa legada.
- **Alternative rejected:** reutilizar `Pessoa` ou `UsuarioOrmEntity`, pois representam funcionarios/contas administrativas.

## RD-3 - CPF

- **Decision:** CPF sera armazenado normalizado em coluna propria, validado na aplicacao e protegido por garantia unica no PostgreSQL.
- **Rationale:** validacao de aplicacao melhora mensagens mas nao atende concorrencia.
- **Implementation note:** usar indice unico parcial conforme registros ativos/historicos definidos pela migration.

## RD-4 - Dados sensiveis

- **Decision:** tipos de deficiencia ficam em entidade propria N:N e serao protegidos por `DADOS_SENSIVEIS`.
- **Rationale:** o `Masked` existente protege respostas, mas nao substitui DTO restrito, autorizacao de write e auditoria sanitizada.
- **Alternative rejected:** mascarar apenas no frontend.

## RD-5 - Auditoria

- **Decision:** usar `AuditoriaPort/TypeOrmAuditoriaAdapter` para o modulo.
- **Rationale:** o adaptador persiste em `LogAuditoria` e participa da transacao corrente.
- **Boundary:** nao usar o `NestLogAuditoriaAdapter` de usuarios sem padronizar os dois mecanismos.

## RD-6 - Dependencia de CEP

- **Decision:** criar `CepConsultaPort` e um adaptador configuravel; nao fixar provedor nesta fase.
- **Rationale:** nao existe integracao real confirmada no repositorio.
- **Pending input:** URL, autenticacao, timeout e fallback devem ser definidos antes da implementacao final.

## RD-7 - Elegibilidade para assento cadeirante

- **Decision:** nao inventar criterios; representar a elegibilidade como `boolean | null` na interface futura.
- **Rationale:** requisito fornece apenas o indicador operacional sem regra de derivacao.
- **Pending input:** criterios aprovados pelo negocio.

## RD-8 - Soft-delete

- **Decision:** usar `ativo=false` e `deletedAt` no espectador.
- **Rationale:** atende desabilitacao sem exclusao fisica e preserva compatibilidade com `BaseEntity`.

## RD-9 - Busca e listagem

- **Decision:** CPF exato normalizado, nome/e-mail com correspondencia parcial, paginacao e mascaramento na resposta de busca.
- **Rationale:** combina os requisitos com os mecanismos atuais de QueryBuilder/CRUD.
- **Pending input:** formato final da mascara de CPF e detalhe se a listagem administrativa deve ver CPF completo.

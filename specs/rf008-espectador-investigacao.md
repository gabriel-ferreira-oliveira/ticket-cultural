# Investigacao do Backend e Pre-Plano do Modulo Espectador (RF008)

**Status:** Documento somente de analise e planejamento. Nenhuma implementacao foi realizada.

## 1. Resumo do estado atual

O backend atual combina NestJS, TypeORM e PostgreSQL em uma estrutura em camadas com elementos de arquitetura hexagonal em modulos como `users` e `assentos`, mas nao adota um modelo unico e uniforme em todo o repositorio.

O projeto ja possui:

- autenticacao JWT;
- autorizacao granular por `@Operation` e roles;
- perfil Administrador e perfil Funcionario/Bilheteiro;
- entidades base de CRUD com `id`, `version`, datas, `deletedAt` e `ultimoUsuarioId`;
- um `CrudService` com transacoes, validadores, hooks, paginacao, filtros, relacoes, mascaramento e concorrencia otimista;
- soft-delete por `deletedAt`;
- migrations PostgreSQL versionadas;
- auditoria em dois adaptadores diferentes;
- pessoa/funcionario/usuario persistidos em tabelas legadas separadas;
- assentos com tipos `SIMPLES`, `DUPLO` e `CADEIRANTE`.

O backend nao possui, no estado confirmado pelo codigo:

- entidade, modulo ou migration de espectador;
- entidade ou migration de dependente;
- entidade ou tipo de dados cadastrado para deficiencia;
- emissao de ingressos, apenas consultas temporariamente simuladas por adaptador fake;
- integracao real de consulta de CEP;
- unicidade de CPF garantida por constraint ou indice no banco para a futura entidade de espectador;
- mecanismo unico e uniforme de auditoria sensivel.

### Divergencia entre especificacao e codigo

A [specs/arquitetura.md](arquitetura.md) descreve uma arquitetura mais nova do que parte do codigo efetivo: UUID em entidades genericas, usuario generico UUID com perfis N:N e SQLite. O codigo efetivo usa PostgreSQL, a entidade de usuario administrativa com ID inteiro e perfis numericos, e um co-existente `User` generico UUID em [apps/backend/src/users/entities/user.entity.ts](../apps/backend/src/users/entities/user.entity.ts).

Esse ponto deve ser tratado como lacuna de convergencia arquitetural, nao como padrao novo a ser criado.

## 2. Mapeamento dos componentes existentes

### 2.1 Entidade base e CRUD generico

| Componente | Localizacao | Responsabilidade atual | Reutilizacao para Espectador | Limitacoes/extensoes |
|---|---|---|---|---|
| `BaseEntity` | [apps/backend/src/common/crud/base.entity.ts](../apps/backend/src/common/crud/base.entity.ts) | ID, versao, datas, `deletedAt` e ultimo usuario | Pode fornecer campos comuns e concorrencia otimista | O tipo real de `ultimoUsuarioId` e inteiro; nao coincide com a documentacao de UUID |
| `CrudService` | [apps/backend/src/common/crud/crud.service.ts](../apps/backend/src/common/crud/crud.service.ts) | Create/update/remove/find, transacoes, validadores, hooks e mascaramento | Estrutura principal para um CRUD de espectadores | Precisa de especializacao para dependentes, CPF, idade, limite e regras sensiveis |
| `CrudConfig` | [apps/backend/src/common/crud/crud.types.ts](../apps/backend/src/common/crud/crud.types.ts) | Declaracao de recurso, entidade, DTOs, relacoes, filtros e ordenacao | Configuracao das rotas e consultas do espectador | Nao resolve regras compostas ou relacionamentos especiais por si |
| `createCrudController` | [apps/backend/src/common/crud/create-crud-controller.ts](../apps/backend/src/common/crud/create-crud-controller.ts) | Rotas CRUD REST, UUID ou integer por ID, roles automaticas | Base para criar/listar/buscar/detalhar/editar/desativar | Busca por CPF/nome/e-mail pode exigir extensoes; desativacao usa `deleteMode: soft` |
| `TransactionRunner` | [apps/backend/src/common/crud/transaction-runner.ts](../apps/backend/src/common/crud/transaction-runner.ts) | `DataSource.transaction` serializada por fila assync | Garante atomicidade do titular, dependentes e relacoes | Deve ser confirmado em concorrencia real PostgreSQL; nao substitui constraints |
| `DtoValidationPipe` | [apps/backend/src/common/crud/pipes/dto-validation.pipe.ts](../apps/backend/src/common/crud/pipes/dto-validation.pipe.ts) | Validacao estrutural class-validator/class-transformer | Obrigatorios, tipos, formato basico e datas | Regras de dominio devem ficar em validadores/hooks |
| `Masked`/`MaskService` | [apps/backend/src/common/crud/masking/masked.decorator.ts](../apps/backend/src/common/crud/masking/masked.decorator.ts), [apps/backend/src/common/crud/masking/mask.service.ts](../apps/backend/src/common/crud/masking/mask.service.ts) | Mascara campos por role em retorno e valida entrada mascaravel | Pode proteger tipos de deficiencia se forem campos decorados ou expostos por DTO separado | Mascara apenas o campo marcado; nao impede por si vazamentos por joins, logs ou auditoria |
| `crud-query` | [apps/backend/src/common/crud/crud-query.ts](../apps/backend/src/common/crud/crud-query.ts) | Paginacao, ordenacao segura e filtros declarativos | Pode listar/paginar espectadores | Busca parcial composta precisa ser configurada ou implementada em consulta especial |

### 2.2 Autorizacao e perfis

| Componente | Localizacao | Responsabilidade atual | Reutilizacao | Limitacoes |
|---|---|---|---|---|
| `JwtAuthGuard` | [apps/backend/src/auth/guards/jwt-auth.guard.ts](../apps/backend/src/auth/guards/jwt-auth.guard.ts) | Extrai e valida JWT | Protecao de todas as operacoes | Identidade confirmada como ID inteiro |
| `JwtStrategy` | [apps/backend/src/auth/strategies/jwt.strategy.ts](../apps/backend/src/auth/strategies/jwt.strategy.ts) | Converte payload em `AuthenticatedUser` | Disponibiliza id, email e nome | Nao transporta perfil dinamico |
| `RolesGuard` | [apps/backend/src/auth/guards/roles.guard.ts](../apps/backend/src/auth/guards/roles.guard.ts) | Consulta role necessaria e nega por padrao | Aplicar roles `espectadores:*` e operacao sensivel | Precisa registrar novas roles no catalogo |
| `PermissionsService` | [apps/backend/src/auth/permissions/permissions.service.ts](../apps/backend/src/auth/permissions/permissions.service.ts) | Resolve role efetiva por perfil e cacheia por 5 minutos | Identifica Funcionarios e Administradores | Implementacao atual usa perfis numericos 1/2 e mapeamento RF007 |
| `SENSITIVE_DATA_ROLE` | `@repo/utils` e [apps/backend/src/auth/permissions/permissions.module.ts](../apps/backend/src/auth/permissions/permissions.module.ts) | Registra a role global de dados sensiveis | Pode representar o perfil Administrador autorizado a dados sensiveis | Funcionario nao deve recebe-la; isso precisa ser confirmado no mapeamento e seeds |

### 2.3 Pessoa e usuarios administrativos

| Componente | Localizacao | Responsabilidade atual | Reutilizacao | Limitacoes |
|---|---|---|---|---|
| `Pessoa` | [apps/backend/src/users/infrastructure/persistence/entities/pessoa.orm-entity.ts](../apps/backend/src/users/infrastructure/persistence/entities/pessoa.orm-entity.ts) | Nome, nascimento, CPF, CEP, telefone, endereco, bairro e sexo | Pode inspirar o modelo cadastral, mas nao deve ser reutilizada diretamente sem adaptacao | E uma entidade de funcionario/usuario; nao representa espectador titular nem dependente |
| `FuncionarioOrmEntity` | [apps/backend/src/users/infrastructure/persistence/entities/funcionario.orm-entity.ts](../apps/backend/src/users/infrastructure/persistence/entities/funcionario.orm-entity.ts) | Vincula pessoa a usuario funcionario | Nao reutilizar como vinculo de espectador | Representa colaborador, nao participante |
| `UsuarioOrmEntity` | [apps/backend/src/users/infrastructure/persistence/entities/usuario.orm-entity.ts](../apps/backend/src/users/infrastructure/persistence/entities/usuario.orm-entity.ts) | Conta administrativa, perfil e credenciais | Reutiliza apenas identidade de ator autenticado | Nao representa espectador |
| `CadastrarUsuarioUseCase` | [apps/backend/src/users/application/use-cases/cadastrar-usuario.use-case.ts](../apps/backend/src/users/application/use-cases/cadastrar-usuario.use-case.ts) | Cadastro administrativo com validacao de CPF/e-mail/telefone | Referencia de padroes de normalizacao e auditoria | Regras sao de Usuario, nao Espectador |
| `TypeOrmUsuarioRepositoryAdapter` | [apps/backend/src/users/infrastructure/adapters/typeorm-usuario-repository.adapter.ts](../apps/backend/src/users/infrastructure/adapters/typeorm-usuario-repository.adapter.ts) | Busca, unicidade, transacao e soft-delete de usuarios | Referencia de busca por nome/CPF/e-mail e ignore-self | Precisa ser especializada para espectador sem confundir usuario com espectador |

### 2.4 Auditoria

Existem dois mecanismos coexistentes:

1. `AuditoriaPort/TypeOrmAuditoriaAdapter` em [apps/backend/src/common/audit/application/ports/auditoria.port.ts](../apps/backend/src/common/audit/application/ports/auditoria.port.ts) e [apps/backend/src/common/audit/infrastructure/adapters/typeorm-auditoria.adapter.ts](../apps/backend/src/common/audit/infrastructure/adapters/typeorm-auditoria.adapter.ts).
   - Grava `LogAuditoria` no banco.
   - Pode integrar a transacao corrente.
   - Recebe usuario numerico e snapshots anteriores/novos.

2. `LogAuditoriaPort/NestLogAuditoriaAdapter` em [apps/backend/src/auditoria/application/ports/log-auditoria.port.ts](../apps/backend/src/auditoria/application/ports/log-auditoria.port.ts) e [apps/backend/src/auditoria/infrastructure/adapters/nest-log-auditoria.adapter.ts](../apps/backend/src/auditoria/infrastructure/adapters/nest-log-auditoria.adapter.ts).
   - Atualmente registra apenas em log da aplicacao.
   - Nao grava em `LogAuditoria`.

Portanto, o modulo Espectador nao deve escolher um dos adapters por convencao informal. A implementacao futura precisa definir qual porta sera usada, preservar a atomicidade e impedir que dados sensiveis entrem nos snapshots de auditoria.

### 2.5 Assentos e futura emissao

- [apps/backend/src/assentos/entities/assento.entity.ts](../apps/backend/src/assentos/entities/assento.entity.ts) possui tipos `SIMPLES`, `DUPLO` e `CADEIRANTE`, de forma confirmada.
- `BloqueioAssento` implementa integridade RESTRICT em assento.
- `IngressoConsultaPort` existe, mas [apps/backend/src/assentos/infrastructure/adapters/fake-ingresso-consulta.adapter.ts](../apps/backend/src/assentos/infrastructure/adapters/fake-ingresso-consulta.adapter.ts) retorna conjuntos vazios.
- O modulo de emissao de ingressos nao existe.
- A TV publica ja possui destaque em memoria, mas nao possui relacao confirmada com espectador ou ingresso.

## 3. Analise de aderencia arquitetural

### 3.1 Preparado para reutilizacao

- CRUD generico com soft-delete e controle de versao.
- Validacao por DTO e por hooks/validadores dentro da transacao.
- N:N generico via `relationInputFields` e `syncRelations`.
- Paginacao, busca textual e filtros declarativos.
- Mascaramento por role.
- Transacoes centralizadas.
- Auditoria persistente em parte do sistema.
- Relacao de assento com tipos operacionais.

### 3.2 Exigira especializacao

- Cadastro composto de titular e dependentes.
- Limite de quatro dependentes por titular.
- Dependente menor de 18 anos sem CPF.
- Unicidade concorrente de CPF.
- Restricao de edicao de CPF por perfil.
- Restricao backend dos tipos de deficiencia.
- Registro auditavel sem diagnosticos sensiveis.
- Desativacao impedindo nova emissao.
- Consulta detalhada por CPF, nome e e-mail.
- Diferenca entre mascaramento e proibicao de edicao/consulta.

### 3.3 Sem suporte identificado

- Entidade Espectador/Dependente/Deficiencia.
- Migration real para essas entidades.
- Integracao real de CEP e bairro.
- Politica completa de elegibilidade de assento cadeirante.
- Modulo de ingresso/historico de emissao.
- Auditoria segura padronizada para dados sensiveis.
- Constraints PostgreSQL especificas para CPF, dependentes e integridade referencial.

### 3.4 Componentes que devem ser preservados

- `JwtAuthGuard`, `RolesGuard`, `PermissionsService` e `Operation`.
- `CrudService`, `CrudConfig`, `createCrudController` e `TransactionRunner`, estendendo os existentes.
- `BaseEntity` e o padrao `deletedAt`.
- `AllExceptionsFilter` e `BusinessException`.
- Migration controlada por TypeORM.
- Estrutura hexagonal dos modulos que possuem portas e adaptadores.

### 3.5 Ajustes arquiteturais futuros

- Resolver a coexistencia dos modelos numerico e UUID antes de definir IDs externos.
- Padronizar a modelagem de usuario para nao reutilizar indevidamente uma entidade administrativa como espectador.
- Exigir politicas consistentes para mascaramento de campos sensiveis em reads e writes.
- Extender o filtro global para reconhecer codigos reais de `23505`, `23503` e outros conflitos PostgreSQL.
- Tornar persistente e transacional o mecanismo de auditoria do CRUD e dos casos de uso especializados.

## 4. Pre-plano de implementacao em alto nivel

### Etapa 1 - Preparacao de dominio

- **Objetivo:** definir os limites entre titular, dependente, tipo de deficiencia e ator autenticado.
- **Componentes existentes:** modulos `users`, `common/crud`, `perfis` e `auditoria`.
- **Extensoes:** especializar casos de uso; nao criar nova estrutura generica se a base atual puder atender.
- **Regras:** dependentes nao sao titulares independentes e nao possuem CPF.
- **Dependencias:** decisoes sobre modelo de usuario e perfil.
- **Risco:** confundir espectador com `Pessoa` administrativa.

### Etapa 2 - Modelagem das entidades

- **Objetivo:** mapear titular, dependente e tipos de deficiencia.
- **Componentes existentes:** `BaseEntity`, TypeORM, `CrudService`, relacao N:N ja usada em perfis.
- **Extensoes:** vinculo titular 1:N com dependentes; relacao N:N entre participantes e tipos de deficiencia; indicadores operacionais derivados.
- **Regras:** titular com CPF unico; ate quatro dependentes; dependente com idade inferior a 18.
- **Dependencias:** decisao sobre identificadores numericos ou UUID.
- **Risco:** excluir ou desvincular dependentes ou historicos por cascata fisica.

### Etapa 3 - Regras de validacao

- **Objetivo:** separar validacao estrutural, regra de dominio e integridade persistente.
- **Componentes existentes:** DTO pipes, validadores de `CrudService`, `BusinessException`, `ValidationException`.
- **Extensoes:** normalizacao de CPF, idade, quantidade, relacionamento ativo e correcao de CPF.
- **Regras:** campos obrigatorios, ignore-self na edicao, limite de dependentes e concorrencia.
- **Garantia adicional:** indices/constraints PostgreSQL.
- **Risco:** considerar validacao da aplicacao suficiente para evitar CPF duplicado.

### Etapa 4 - Persistencia e migrations

- **Objetivo:** criar tabelas, relacoes, indices e migrations versionadas.
- **Componentes existentes:** migrations em `apps/backend/src/database/migrations-postgres/`.
- **Extensoes:** indice unico parcial ou normalizado para CPF ativo e tabelas pivôs de deficiencia.
- **Regras:** desabilitacao via `deletedAt` e/ou `ativo=false`, sem exclusao fisica.
- **Dependencias:** modelo de IDs e relacao com ingressos/historico.
- **Risco:** migrations inconsistentes com entidades e codigo legado.

### Etapa 5 - Casos de uso e CRUD

- **Objetivo:** organizar cadastro composto, edicao, desativacao e consulta.
- **Componentes existentes:** `CrudService`, factory de controller, casos de uso hexagonais de `users` e `assentos`.
- **Extensoes:** operacoes especiais para dependentes e correcao de CPF; endpoints extras onde o CRUD nao representar toda a operacao.
- **Regras:** todas as mutacoes devem ocorrer dentro da mesma transacao.
- **Dependencias:** validacao, autorizacao e auditoria.

### Etapa 6 - Autorizacao e dados sensiveis

- **Objetivo:** diferenciar papel de cadastro de papel de consulta/edicao sensivel.
- **Componentes existentes:** `@Operation`, `RolesGuard`, `PermissionsService`, `SENSITIVE_DATA_ROLE`.
- **Extensoes:** roles especificas de espectador e restricao da relacao de deficiencias.
- **Regras:** Funcionarios coletam na criacao, mas nao veem nem editam tipos existentes; Administrador pode ve-los e corrigi-los.
- **Dependencias:** definicao final de perfis e roles.

### Etapa 7 - Auditoria

- **Objetivo:** registrar criacao, alteracao, desativacao e correcao de CPF.
- **Componentes existentes:** `LogAuditoria`, adaptadores persistente e em log.
- **Extensoes:** escolha da porta oficial e redacao segura dos snapshots.
- **Regras:** nunca incluir diagnosticos sensiveis em texto ou JSON de auditoria; registrar ator, entidade, recurso, acao e momento.
- **Dependencias:** transacao da mutacao.

### Etapa 8 - Consultas e paginacao

- **Objetivo:** oferecer busca por CPF/nome/e-mail e listagem administrativa.
- **Componentes existentes:** `crud-query`, repositorio de usuarios e listagem numerica.
- **Extensoes:** busca parcial de texto, CPF normalizado e mascaramento de CPF no retorno.
- **Regras:** listagem restrita ao Administrador; ativos e desativados conforme padrao definido.
- **Dependencias:** modelagem, mascaramento e autorizacao.

### Etapa 9 - Integracao futura de ingressos

- **Objetivo:** disponibilizar indicadores sem diagnostico sensivel.
- **Componentes existentes:** portas e entidades de assentos; adaptador fake de ingresso.
- **Extensoes:** consulta de espectador ativo, `necessita_assento_duplo` e elegibilidade derivada.
- **Regras:** desativado nao pode receber novo ingresso; assento da futura emissao usa indicador operacional.
- **Dependencias:** definicao da elegibilidade cadeirante e implementacao real de ingressos.

### Etapa 10 - Testes

- **Objetivo:** validar regras isoladas e fluxos integrados.
- **Componentes existentes:** Jest/Jest integration e testes PostgreSQL em [apps/backend/src/database/migrations.integration.spec.ts](../apps/backend/src/database/migrations.integration.spec.ts).
- **Casos prioritarios:** CPF concorrente, ignore-self, dependente maior/18, quatro dependentes, roles sensiveis, soft-delete, versao conflitante, transacao parcial e integridade de historico.

## 5. Matriz de regras e mecanismos

| Regra | Origem | Mecanismo atual utilizavel | Camada | Extensao/garantia | Situacao |
|---|---|---|---|---|---|
| Nome completo obrigatorio | RF008.01 | DTO `class-validator` | Transporte/dominio | Mensagens e normalizacao | Parcialmente atendida |
| CPF titular obrigatorio e unico | RF008.01/RF008.02 | Validadores de usuario existentes como referencia | Aplicacao + banco | Normalizacao, `ignore-self`, indice/constraint PostgreSQL unico | Sem suporte para espectador |
| Data de nascimento obrigatoria | RF008.01 | DTO class-validator e entidade Pessoa como referencia | Transporte/dominio | Validacao de formato e idade | Sem suporte |
| CEP/endereco/telefone obrigatorios | RF008.01 | Campos da entidade Pessoa e validadores | Transporte/dominio | Normalizacao e validacao especifica | Parcialmente atendida |
| Bairro preenchido por CEP | RF008.01 | Nenhum mecanismo real identificado | Infraestrutura | Adaptador de CEP ou integracao futura | Sem suporte identificado |
| Sexo opcional | RF008.01 | Campo Pessoa como referencia | Transporte/persistencia | Extensao ou enum, se aprovado | Sem suporte |
| `possui_deficiencia` | RF008.01 | Nenhum campo identificado | Dominio/persistencia | Decidir modelagem booleana | Sem suporte |
| Tipos de deficiencia N:N | RF008.01 | N:N de perfis/acoes e `syncRelations` | Dominio/persistencia | Entidade propria e tabela pivô | Sem suporte/estrutura generica parcialmente reutilizavel |
| `necessita_assento_duplo` | RF008.01/RF008.05 | Nenhum mecanismo confirmado | Persistencia + integracao | Campo operacional ou indicador derivado sem diagnostico | Sem suporte |
| Elegibilidade cadeirante | RF008.05 | Tipo `CADEIRANTE` em Assento | Integracao futura | Definicao de regra ainda pendente | Lacuna |
| Dependentes 0 a 4 | RF008.03 | Hooks/validadores transacionais | Dominio/aplicacao | Contagem no mesmo transacao e constraint aplicacional | Sem suporte |
| Dependente menor de 18 anos | RF008.03 | Nenhum validador confirmado | Dominio | Calculo a partir da data atual com timezone consistente | Sem suporte |
| Grau de parentesco obrigatorio | RF008.03 | DTO class-validator | Transporte/dominio | Enum ou tabela controlada | Sem suporte |
| Dependente sem CPF | RF008.03 | Nenhuma entidade confirmada | Modelagem/persistencia | Coluna inexistente ou nao obrigatoria por entidade separada | Sem suporte |
| Vinculo ao titular | RF008.03 | Relacoes N:1 ou tabelas existentes como referencia | Persistencia | FK com integridade RESTRICT/N:1, sem cascata destrutiva | Sem suporte |
| Corrigir CPF apenas Administrador | RF008.02 | Role sensivel e `@Operation` | Aplicacao/backend | DTO por perfil/role e check antes da persistencia | Sem suporte |
| Funcionario nao ve/edita tipos de deficiencia | RF008.04/RF008.05 | `Masked` e role sensivel | Serializacao/autorizacao | Decorar campos ou usar output separado; bloquear write por role | Parcialmente atendido pelo framework generico |
| Administrador ve/edita tipos de deficiencia | RF008.04/RF008.05 | `SENSITIVE_DATA_ROLE` | Serializacao/autorizacao | Confirmar role do Administrador e permitir write apenas com role | Parcialmente atendido |
| Auditoria sem dados sensiveis | RNF08/RNF11 | `LogAuditoria` pode salvar snapshots | Auditoria/persistencia | Sanitizacao explicita antes de registrar | Sem suporte identificado |
| Edicao com controle de versao | RF008.02 | `@VersionColumn`, update por id+version | Aplicacao/banco | Preservar check nas operacoes especiais | Atendida no CRUD generico |
| Edicao atomica titular/dependentes | RF008.02 | `TransactionRunner` | Persistencia | Aplicar a mutacao composta dentro da transacao | Infraestrutura atendida; operacao nao implementada |
| Soft-delete | RF008.03 | `deleteMode: soft`, `deletedAt` | Persistencia | Manter cadastro e dependentes sem cascata fisica | Atendida no CRUD |
| Impedir nova emissao quando desativado | RF008.03 | Nenhum modulo de emissao confirmado | Integracao futura | Validar ativo do espectador na emissao | Sem suporte |
| Preservar historico de ingressos | RF008.03 | Nenhuma tabela de ingressos confirmada | Persistencia | FK RESTRICT/sem cascata e referencial estavel | Sem suporte |
| Busca por CPF | RF008.04 | Repository de usuario e QueryBuilder | Aplicacao/persistencia | Normalizacao e filtro PostgreSQL seguro | Sem suporte para espectador |
| Busca parcial por nome/e-mail | RF008.04 | `LIKE` no adapter de usuario e filtros genericos | Aplicacao/persistencia | Implementar OR controlado e paginacao | Parcialmente atendida |
| CPF mascarado em busca/listagem | RF008.04/RF008.05 | `Masked` generico | Serializacao | Definir mascara exata ou usar DTO de resposta | Parcialmente atendido |
| Listagem restrita ao Administrador | RF008.05 | `@Operation` + RolesGuard | Backend/frontend | Role exclusiva ou restricao composta | Sem suporte para espectador |
| Concorrencia de CPF | RF008.02 | Nenhum; validacao de aplicacao em outros modulos | Banco + aplicacao | Constraint/indice unico + tratamento de QueryFailedError PostgreSQL | Sem suporte |

## 6. Dependencias e impactos

### Confirmados no codigo

- **Autorizacao:** todas as novas rotas devem passar por `JwtAuthGuard` e `@Operation`.
- **Perfis:** o perfil efetivo de `Administrador` recebe todas as roles no seed, enquanto o perfil Funcionario/Bilheteiro possui matriz RF007. A nova role sensivel precisa ser auditada nessa matriz.
- **Assentos:** tipos operacionais JA existem, mas nao possuem relacao confirmada com espectador.
- **Auditoria:** o modulo de assentos usa `AuditoriaPort` persistente; usuarios usam outra porta em log.
- **Usuario:** a entidade de usuario administrativo usa tabelas `Pessoa`, `Funcionario` e `Usuario`, com ID numerico.
- **Base de pessoas:** `Pessoa` ja possui varios campos iguais ao titular, mas nao deve ser assumida como entidade de espectador sem analise posterior.

### Previstos pelos requisitos

- **Emissao de ingressos:** validara espectador ativo e consumira indicadores operacionais.
- **Selecao de assentos:** precisara receber elegibilidade operacional sem diagnostico.
- **Historico:** precisa preservar FK ou referencia do espectador desativado.
- **Dashboard:** poderia consumir indicadores agregados, exigindo nao exposicao de dados sensiveis.
- **Auditoria:** precisa registrar dependentes sem gerar dados sensiveis indevidos.

## 7. Riscos, lacunas e decisoes pendentes

### Prioridade alta

1. **Divergencia de modelo de usuario:** o JWT usa ID numerico; parte da base generica usa UUID. Nao definir isso pode quebrar permissoes e referencias.
2. **CPF sem constraint PostgreSQL:** validacao concorrente somente em aplicacao nao garante unicidade.
3. **Dados sensiveis:** `@Masked` mascara resposta, mas nao substitui DTO restrito, autorizacao de write e sanitizacao de logs/auditoria.
4. **Auditoria duplicada:** os dois adaptadores podem gerar rastros inconsistentes.
5. **Historico inexistente:** nao ha como confirmar a integridade futura com ingressos sem o modulo de emissao.

### Lacunas documentais

1. Estrutura de dependentes no caso de uso anexado diverge do requisito complementar: caso de uso mostra cadastro separado; requisito determina vinculo ao titular sem CPF.
2. O caso de uso fala em exclusao; o requisito determina desabilitacao logica.
3. O requisito nao define como derivar elegibilidade para assento de cadeirante.
4. Nao foi identificado adaptador real de consulta de CEP.
5. Nao existe enum ou catalogo confirmado de tipos de deficiencia.
6. Nao foi encontrado formato definido para mascara de CPF.
7. O modo de listar ativos/desativados precisa ser confirmado pelo padrao funcional.

### Pendencias externas

- API autorizada para consulta de CEP.
- Dicionario de graus de parentesco.
- Catalogo de tipos de deficiencia.
- Criterios de elegibilidade para assento cadeirante.
- Contrato da futura emissao de ingressos.

## 8. Sequencia recomendada para implementacao futura

1. **Consolidar o modelo de IDs e perfis** antes de criar entidades novas.
2. **Confirmar dependencias pendentes**: CEP, deficiencias, parentesco e elegibilidade cadeirante.
3. **Definir o modelo de titular/dependente** sem reutilizar `Pessoa` administrativa por heranca.
4. **Criar migration e entidades** com FKs, indices e unicidade de CPF.
5. **Estender `CrudService` apenas com validadores/hooks necessarios**; nao criar outra base paralela.
6. **Adicionar validacoes compostas** de idade, parentesco, quantidade e correcao de CPF.
7. **Definir roles e mascaramento sensivel** para criacao, detalhe, edicao e listagem.
8. **Padronizar auditoria persistente**, incluindo sanitizacao e atomicidade.
9. **Implementar buscas e listagem paginada** por CPF, nome e e-mail.
10. **Planejar desativacao e preservacao de historico** antes da integracao com ingressos.
11. **Criar a porta de integracao operacional** para emissao, sem diagnosticos sensiveis.
12. **Validar migracoes e concorrencia PostgreSQL**, cobrindo todos os cenarios de integridade.

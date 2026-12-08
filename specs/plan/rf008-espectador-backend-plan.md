# Plano de Implementacao Backend: Modulo Espectador (RF008)

> **Fonte principal:** [Analise e pre-plano do RF008](../rf008-espectador-investigacao.md)
> **Arquitetura:** [Especificacao Arquitetural](../arquitetura.md)
> **Scope confirmada:** incluir cadastro, edicao, desabilitacao, busca, listagem, autorizacao, auditoria, dados sensiveis e preparacao para emissao de ingressos do espectador. **Nao incluir entidade nem regras de dependentes nesta entrega.** O modelo deve reservar relacoes e pontos de extensao sem criar dependencia de dependentes no dominio.
> Em caso de divergencia nao coberta por este plano, a especificacao RF008 prevalece sobre supostos padroes.

## Regras de Execucao

1. Seguir as fases em ordem e manter cada dependencia identificada antes da fase seguinte.
2. O backend sera implementado com TDD: testes de dominio, unidade e integracao antes da implementacao correspondente.
3. Reutilizar `BaseEntity`, `CrudService`, `CrudConfig`, `createCrudController`, `TransactionRunner`, `Masked`, `@Operation`, `RolesGuard`, `AllExceptionsFilter` e `AuditoriaPort`.
4. Nao criar uma nova infraestrutura generica paralela. O modulo Espectador estendera o CRUD generico existente.
5. Todos os hooks e validadores do `CrudService` serao metodos privados nomeados no construtor. Funcoes anonimas extensas nao serao utilizadas.
6. Toda variavel, parametro, retorno e propriedade sera fortemente tipado. `any`, `as any` e `<any>` ficam proibidos.
7. Regras de dominio lanaram classes que estendem `Error`; controllers/adaptadores as traduzirao para `BusinessException` ou `ValidationException`.
8. Nenhuma mutacao parcial sera permitida. Cadastro, edicao de relacionamentos e auditoria composta acontecerao dentro da mesma transacao.
9. Dados sensiveis nao poderao aparecer em logs, `valoresAnteriores`, `valoresNovos`, payloads de auditoria ou responses de Funcionarios.
10. O modulo nao implementara dependentes nem exclusao fisica. Sera preparado por um relacionamento opcional futuro, sem entidade ou migration de dependente nesta entrega.

**Skills ativas previstas:** `generic-crud-usecase`, `nestjs-best-practices`, `nestjs-testing-expert`, `clean-code`.

## Resumo

O backend sera adicionado como o modulo hexagonal `espectadores`, utilizando a entidade base e o CRUD generico existentes. O modulo tera entidade propria de espectador, entidade propria para tipos de deficiencia e tabela N:N de associacao, sem criar entidade de dependente nesta entrega.

O cadastro conservara os dados cadastrais do titular, normalizara CPF e CEP, aplicara unicidade em aplicacao e PostgreSQL, validara autorizacao por perfil, mascarara ou omitira tipos de deficiencia conforme a role, e registrara mudancas em auditoria persistente. Buscas e listagens usarao consultas especializadas quando o CRUD generico nao expressar satisfatoriamente CPF, nome, e-mail e retorno mascarado.

## Technical Context

**Language/Version:** TypeScript 5.x, NestJS 11.

**Primary Dependencies:** TypeORM 0.3, PostgreSQL, class-validator, class-transformer, Swagger, Nest JWT, Bcrypt apenas quando relacionado a modulos existentes.

**Storage:** PostgreSQL via `apps/backend/src/database/postgres-data-source.ts`; migrations em `apps/backend/src/database/migrations-postgres/`.

**Testing:** Jest backend, testes unitarios de dominio/servico, testes de integracao PostgreSQL existentes e testes de migrations.

**Target Platform:** API REST backend no monorepo.

**Performance Goals:** Paginas limitadas por `CrudService`, filtros parametrizados e indices em CPF, nome, e-mail e chaves de relacao.

**Constraints:**
- Arquitetura efetiva do repositorio, sem substituicao por arquitetura paralela.
- IDs novos de espectador e tipos de deficiencia seguem `BaseEntity` com UUID.
- A entidade nao reutilizara diretamente `Pessoa`, `FuncionarioOrmEntity` ou `UsuarioOrmEntity`, pois representam usuarios administrativos.
- Soft-delete e desativacao nao farao exclusao fisica.
- PostgreSQL sera a garantia final de unicidade de CPF.
- A elegibilidade de assento de cadeirante sera somente uma porta quando houver criterios aprovados; neste plano nao sera inventada.

## Constitution Check

**Estado:** nao existe `constitution.md` nem topologia de projeto no repositorio atual. Por isso o gate usa as regras realmente confirmadas em `AGENT.md` e no codigo.

- Integridade e arquitetura: PASS com reutilizacao do CRUD generico.
- Proibicao de `any`: PASS planejado.
- TDD: PASS planejado.
- Hooks privados nomeados: PASS planejado.
- Erros de dominio: PASS planejado.
- Transacoes: PASS planejado.
- Dependentes excluidos desta entrega: PASS conforme restricao do usuario.
- Dados sensiveis LGPD: PASS planejado, sujeito a confirmar o catalogo de tipos.
- Evidencia de migration: PASS planejado.

## Applied Guidelines

- **Regra local do monorepo:** uso de NestJS, TypeORM, DTO class-validator, ExceptionFilter e Clean Architecture.
- **generic-crud-usecase:** `CrudConfig` isolada em `espectador.config.ts`, service estendendo `CrudService`, hooks privados nomeados e relacoes declarativas.
- **NestJS/Jest:** testes unitarios e integracao antes da implementacao, sem `any`.
- **Guideline system:** nenhuma guideline de migracao/framework se aplica; nao houve substituicao de framework nesta feature.

## Implementation Steps

### Step 1.1 - Definir contratos e dominios do espectador

- **Requirements:** REQ-RF008-01, REQ-RF008-02, REQ-RF008-04, REQ-RF008-05
- **Design inputs:** [Analise RF008](../rf008-espectador-investigacao.md), [BaseEntity](../../apps/backend/src/common/crud/base.entity.ts), [UsuarioDomainError](../../apps/backend/src/users/domain/errors/usuario-domain.errors.ts)
- **Description:** Criar os contratos compartilhados necessarios em `packages/utils`: DTO de espectador, resultado paginado ja existente, papel operacional e codigos de erro RF008. Criar o dominio de espectador em `apps/backend/src/espectadores/domain/` sem criar dependentes.
- **Project Structure:** a entidade `Espectador` sera independente de `Pessoa` administrativa.
- **Deliverables:** classes de erro de dominio, normalizadores puros de CPF/telefone/email/CEP e interfaces de entrada/saida.

### Step 2.1 - Modelagem das entidades e relacionamentos escalaveis

- **Requirements:** REQ-RF008-01, REQ-RF008-03
- **Design inputs:** [Pessoa atual](../../apps/backend/src/users/infrastructure/persistence/entities/pessoa.orm-entity.ts), [Perfil N:N](../../apps/backend/src/perfis/entities/perfil.entity.ts)
- **Description:** Implementar `Espectador` estendendo `BaseEntity`, com os dados cadastrais obrigatorios/opcionais, `ativo`, `necessitaAssentoDuplo`, marcador/relacao de tipos de deficiencia e `possuiDeficiencia`.
- **Escalabilidade:** reservar a futura relacao de dependentes por meio de um modelo unico de participantes ou por uma FK futura em entidade separada, mas nao criar entidade nem tabela de dependentes nesta entrega.
- **Types:** criar `TipoDeficiencia` como entidade catalogada e relacionar N:N a `Espectador`.

### Step 3.1 - Criar migrations PostgreSQL e garantias de integridade

- **Requirements:** REQ-RF008-01, REQ-RF008-03, REQ-RF008-04
- **Design inputs:** [migrations PostgreSQL](../../apps/backend/src/database/migrations-postgres/)
- **Description:** Criar migration para `espectadores`, `tipos_deficiencia` e tabela N:N. Adicionar CPF normalizado persistido em coluna propria, indice unico parcial para CPF ativo e indices por nome/e-mail.
- **Database guarantees:** `UNIQUE` ou indice unico parcial para CPF conforme registros ativos e historicos definidos pela migration; FK da relacao N:N; `ON DELETE RESTRICT/CASCADE` somente em entidades catalogadas sem destruir historico.
- **No data loss:** soft-delete nao fara drop de espectador nem tipos associados.

### Step 4.1 - Implementar validacao de dominio e persistencia

- **Requirements:** REQ-RF008-01, REQ-RF008-02
- **Design inputs:** [CrudService](../../apps/backend/src/common/crud/crud.service.ts), [Usuario repository](../../apps/backend/src/users/infrastructure/adapters/typeorm-usuario-repository.adapter.ts)
- **Description:** Criar DTOs, config CRUD, service, repository/ports e adapter especializados. Validadores cobriram obrigatorios, formato, CPF, CEPe ocupacao, unicidade, ignore-self e relacoes.
- **Error mapping:** cada erro de dominio sera convertido por um mapper para `BusinessException` ou `ValidationException`.
- **Concurrency:** update usara `version` e predicate `{ id, version }`; removals nao farao hard-delete.

### Step 5.1 - Autorizar cadastro, edicao, busca e listagem

- **Requirements:** REQ-RF008-01, REQ-RF008-02, REQ-RF008-04, REQ-RF008-05
- **Design inputs:** [Operation](../../apps/backend/src/auth/permissions/operation.decorator.ts), [RolesGuard](../../apps/backend/src/auth/guards/roles.guard.ts), [PermissionsService](../../apps/backend/src/auth/permissions/permissions.service.ts)
- **Description:** Registrar roles `espectadores:create/read/update/delete` e, se necessario, uma role operacional de consulta de indicadores. Restrigir listagem a perfil Administrador.
- **Sensitive fields:** tipos de deficiencia somente serao enviados/editaveis por quem possui `DADOS_SENSIVEIS`; payload de Funcionarios na criacao permite informar inicialmente, mas reads/update posteriores os omitem ou negam a entrada.
- **CPF correction:** somente Administrador podera alterar CPF.

### Step 6.1 - Implementar soft-delete e desativacao

- **Requirements:** REQ-RF008-03
- **Design inputs:** [CrudService.remove](../../apps/backend/src/common/crud/crud.service.ts), [Assento bloqueio](../../apps/backend/src/assentos/entities/bloqueio-assento.entity.ts)
- **Description:** Extender a operacao remove com `ativo=false` e `deletedAt`, validando versao e auditoria em transacao.
- **Ticket history:** nao criar cascata fisica nem apagar dados agregados. O impacto real da integridade sera fechado pela porta de ingressos quando o modulo existir.
- **Emission guard:** criar uma porta ou consulta que o futuro emissor consulte para impedir emissao de espectador desabilitado.

### Step 7.1 - Implementar auditoria segura

- **Requirements:** RNF08, RNF11
- **Design inputs:** [AuditoriaPort](../../apps/backend/src/common/audit/application/ports/auditoria.port.ts), [LogAuditoria](../../apps/backend/src/common/audit/entities/log-auditoria.entity.ts)
- **Description:** Usar `AuditoriaPort/TypeOrmAuditoriaAdapter` como adaptador persistente do modulo Espectador. Registrar CREATE, UPDATE, SOFT_DELETE e CPF_CORRECTION com ator numerico, entidade, ID, momento e correlationId.
- **Sanitization:** auditara somente metadados e campos nao sensiveis. CPF nao sera registrado em valor antigo/novo, apenas no auditoria de correcao sem revelar o dado. Tipos de deficiencia nunca entrarao nos snapshots.
- **Transaction:** auditoria sera realizada pela mesma transacao de cada mutacao.

### Step 8.1 - Implementar busca, paginacao e retorno mascarado

- **Requirements:** REQ-RF008-04, REQ-RF008-05
- **Design inputs:** [crud-query](../../apps/backend/src/common/crud/crud-query.ts), [TypeOrmUsuarioRepositoryAdapter](../../apps/backend/src/users/infrastructure/adapters/typeorm-usuario-repository.adapter.ts)
- **Description:** Criar consultas por CPF exato normalizado, nome com ILIKE parcial e e-mail com ILIKE parcial. A busca sera paginada e retornara nome, CPF mascarado, telefone e data de nascimento.
- **List:** GET padrao ou endpoint especializado retornara registro basico; somente Administrador tera acesso. Pode incluir filtro de status ativo/desativado conforme o padrao existente.
- **Sensitive detail:** o detalhe nao retornara tipos de deficiencia para Funcionarios.

### Step 9.1 - Integrar consulta de CEP e portas externas

- **Requirements:** REQ-RF008-01
- **Design inputs:** lacuna identificada na analise, nao existe adapter real.
- **Description:** Criar `CepConsultaPort` e adaptador TypeScript configuravel por variavel de ambiente. O use case do cadastro consultara CEP e preencheria bairro; falha externa sera erro de dominio sem persistir cadastro.
- **Gate:** o provedor real e o tratamento de disponibilidade devem ser decididos antes da implementacao do adapter.

### Step 10.1 - Preparar integracao operacional com ingressos e assentos

- **Requirements:** REQ-RF008-05, RF005.02
- **Design inputs:** [Assento](../../apps/backend/src/assentos/entities/assento.entity.ts), [IngressoConsultaPort](../../apps/backend/src/assentos/application/ports/ingresso-consulta.port.ts)
- **Description:** Expor uma porta de consulta de espectador ativo com `necessitaAssentoDuplo` e indicador booleano de elegibilidade operacional, sem retornar diagnosticos.
- **Wheelchair rule:** nao derivar elegibilidade ate existir regra oficial. A interface podera reservar `elegivelEspacoCadeirante: boolean | null`, sendo `null` enquanto a regra estiver pendente.
- **Future ticket module:** somente o emissor consultara a porta; o espectador nao sera alterado por este plano.

### Step 11.1 - Validar migrations, seguranca e regras

- **Requirements:** todas
- **Description:** Cobrir unitarios de dominio, service, mapper, DTO e relacao N:N, integracao PostgreSQL e seguranca backend.
- **Acceptance:** todos os cenarios de unicidade, concorrencia, LGPD, soft-delete e integridade passam no backend.

## Classes de Erros de Dominio

O modulo criara classes concretas que estendem `Error`, seguindo o padrao existente em `assentos/domain/errors` e `users/domain/errors`:

- `EspectadorDomainError`: classe base opcional com codigo de dominio e nome da classe.
- `EspectadorCpfInvalidoError`
- `EspectadorCpfDuplicadoError`
- `EspectadorCpfNaoPodeSerAlteradoError`
- `EspectadorNaoEncontradoError`
- `EspectadorInativoError`
- `EspectadorVersaoConflitanteError`
- `EspectadorDeficienciaNaoAutorizadaError`
- `TipoDeficienciaInvalidoError`
- `CepInvalidoError`
- `CepConsultaIndisponivelError`
- `EspectadorCampoObrigatorioError`

Um `espectador-error.mapper.ts` sera responsavel por traduzir essas classes em `BusinessException` ou `ValidationException`, preservando HTTP 400/403/404/409 e codigos em `ERROR_CODES`.

## Project Structure

```text
apps/backend/src/espectadores/
  application/
    ports/
    use-cases/
  domain/
    entities/
    errors/
    validators/
  dto/
  infrastructure/
    adapters/
    http/
      controllers/
      mappers/
  entities/
  espectadores.service.ts
  espectador.config.ts
  espectadores.controller.ts
  espectadores.module.ts

apps/backend/src/database/migrations-postgres/
  <timestamp>-CreateEspectadores.ts
```

Os metodos de cadastro/edicao no service devem ser feitos por casos de uso ou por hooks especializados quando forem validações compartilhadas pelo CRUD; nao criar um novo motor generico paralelo.

## Testing Strategy

- **appType:** API-only REST.
- **Critical journeys:**
  - Cadastrar espectador titular com dados validos.
  - Rejeitar CPF duplicado e garantir unicidade em concorrencia.
  - Editar como Funcionário sem alterar CPF ou tipos sensiveis.
  - Editar como Administrador incluindo CPF e tipos sensiveis.
  - Desabilitar sem alterar nem remover historico.
  - Buscar por CPF/nome/e-mail e listar paginado.
- **primaryValidationStack:** Jest unitario + integracao PostgreSQL/docker-compose.
- **fallbackMatrix:**
  - `infra-tier`: PostgreSQL do docker-compose; fallback para PostgreSQL local apenas em desenvolvimento.
  - `browser-tier`: nao aplicavel nesta entrega backend.
- **Environment requirements:** Docker Compose para PostgreSQL, `JWT_SECRET`, configuracao de banco e, somente quando implementado, configuracao do provedor de CEP.
- **knownGaps:** elegibilidade cadeira e provedor de CEP dependem de decisao externa.
- **Test data strategy:** IDs UUID isolados, CPF sinteticamente unico por fixture, banco de teste separado e cleanup por transacao.
- **Acceptance criteria:** testes passando, migration up/down funcionando, nenhum dado sensivel em auditoria ou response indevido e nenhuma mutacao parcial.

## Task Breakdown

### Phase 1 - Setup e contratos compartilhados

- [ ] T001 [Plan:1.1] Ler `specs/rf008-espectador-investigacao.md`, `specs/arquitetura.md` e os componentes confirmados em `apps/backend/src/common/crud/` antes de alterar o projeto.
- [ ] T002 [P] [Plan:1.1] Criar os testes de contrato em `packages/utils/src/contracts/contracts.spec.ts` para os DTOs e codigos de erro de espectador.
- [ ] T003 [Plan:1.1] Atualizar `packages/utils/src/contracts/entities.ts` com contrato de `EspectadorDto`, resultado basico de busca e indicadores operacionais.
- [ ] T004 [Plan:1.1] Atualizar `packages/utils/src/contracts/error-codes.ts` com os codigos `ESPECTADOR_*`, `TIPO_DEFICIENCIA_*` e `CPF_CORRECTION_INVALID`.
- [ ] T005 [Plan:1.1] Exportar os novos contratos em `packages/utils/src/index.ts` e validar build/test.

### Phase 2 - Dominio, erros e adapters externos

- [ ] T006 [P] [Plan:1.1] Criar classes em `apps/backend/src/espectadores/domain/errors/` estendendo `Error`, com codigo e mensagem.
- [ ] T007 [P] [Plan:1.1] Criar validadores puros em `apps/backend/src/espectadores/domain/validators/` para CPF, e-mail, telefone, CEP e data de nascimento.
- [ ] T008 [Plan:1.1] Criar `apps/backend/src/espectadores/infrastructure/http/mappers/espectador-error.mapper.ts` traduzindo erros para `BusinessException`/`ValidationException`.
- [ ] T009 [P] [Plan:9.1] Criar `apps/backend/src/espectadores/application/ports/cep-consulta.port.ts` sem acoplamento a provedor concreto.
- [ ] T010 [Plan:9.1] Criar adaptador de CEP configuravel em `apps/backend/src/espectadores/infrastructure/adapters/` com fake/teste antes de configurar qualquer provedor externo.

### Phase 3 - Persistencia, entidades e migration

- [ ] T011 [Plan:2.1] Criar testes de entidade/migration em `apps/backend/src/database/migrations.integration.spec.ts` para tabelas e indices.
- [ ] T012 [Plan:2.1] Criar `apps/backend/src/espectadores/entities/espectador.entity.ts` estendendo `BaseEntity`, com `ativo`, dados cadastrais e indicador operacional.
- [ ] T013 [Plan:2.1] Criar `apps/backend/src/espectadores/entities/tipo-deficiencia.entity.ts`.
- [ ] T014 [Plan:2.1] Criar associacao N:N em `Espectador` e `TipoDeficiencia` com tabela pivô, sem criar entidade de dependente.
- [ ] T015 [Plan:3.1] Criar migration PostgreSQL em `apps/backend/src/database/migrations-postgres/` para tabelas, FKs e indices.
- [ ] T016 [Plan:3.1] Adicionar indice unico parcial normalizado de CPF ativo e indice de nome/e-mail.
- [ ] T017 [Plan:3.1] Registrar novas entidades em `apps/backend/src/database/postgres-data-source.ts`.
- [ ] T018 [Plan:3.1] Executar migration up/down e testes de unicidade, soft-delete e integridade.

### Phase 4 - DTOs, repository, config e CRUD

- [ ] T019 [Plan:4.1] Criar testes unitarios em `apps/backend/src/espectadores/espectadores.service.spec.ts` antes do service.
- [ ] T020 [Plan:4.1] Criar `apps/backend/src/espectadores/dto/espectador.dto.ts` com validacoes class-validator.
- [ ] T021 [Plan:4.1] Criar `apps/backend/src/espectadores/espectador.config.ts` reutilizado pelo service e controller.
- [ ] T022 [Plan:4.1] Criar ports de repositorio/consulta em `apps/backend/src/espectadores/application/ports/`.
- [ ] T023 [Plan:4.1] Criar adapter TypeORM em `apps/backend/src/espectadores/infrastructure/adapters/typeorm-espectador-repository.adapter.ts`.
- [ ] T024 [Plan:4.1] Criar `apps/backend/src/espectadores/espectadores.service.ts` estendendo `CrudService`, com hooks privados nomeados.
- [ ] T025 [Plan:4.1] Implementar validadores create/update de CPF unico, ignore-self, tipos ativos, CEP e formatacao.
- [ ] T026 [Plan:4.1] Implementar relacao N:N por `relationInputFields`/`syncRelations`, sem expor dados sensiveis indevidamente.

### Phase 5 - Authorization, controller e modulos

- [ ] T027 [Plan:5.1] Criar testes para roles de cadastro, consulta, edicao e desabilitacao.
- [ ] T028 [Plan:5.1] Criar `apps/backend/src/espectadores/espectadores.controller.ts` estendendo `createCrudController(espectadorCrudConfig)`.
- [ ] T029 [Plan:5.1] Registrar role `espectadores:create/read/update/delete` no catalogo por meio de `@Operation`.
- [ ] T030 [Plan:5.1] Implementar bloqueio backend de CPF, tipos sensiveis e edicao sensivel por role.
- [ ] T031 [Plan:5.1] Criar `apps/backend/src/espectadores/espectadores.module.ts` e registra-lo em `apps/backend/src/app.module.ts`.

### Phase 6 - Desabilitacao, auditoria e busca

- [ ] T032 [Plan:6.1] Criar testes de desabilitacao e auditoria em transacao.
- [ ] T033 [Plan:6.1] Estender o validador remove para `ativo=false`/`deletedAt` e versao.
- [ ] T034 [Plan:7.1] Implementar auditoria persistente para CREATE, UPDATE, SOFT_DELETE e CPF_CORRECTION sem snapshots sensiveis.
- [ ] T035 [Plan:8.1] Criar consulta especializada por CPF, nome e e-mail com paginacao e filtros parametrizados.
- [ ] T036 [Plan:8.1] Criar DTO de busca/listagem contendo nome, CPF mascarado na busca, telefone e data de nascimento.
- [ ] T037 [Plan:8.1] Restringir listagem ao perfil Administrador e detalhamento sensivel por role.

### Phase 7 - Emissao futura e validacao final

- [ ] T038 [Plan:10.1] Criar `espectador-consulta.port.ts` para consulta futura de ingresso, contendo status ativo e indicadores operacionais.
- [ ] T039 [Plan:10.1] Definir `elegivelEspacoCadeirante: boolean | null` sem derivar criterio nao especificado.
- [ ] T040 [Plan:11.1] Criar testes de concorrencia de CPF, ignore-self e constraint PostgreSQL.
- [ ] T041 [Plan:11.1] Criar testes de transacao rollback para falhas de relacionamento ou auditoria.
- [!] T042 [Plan:9.1] Confirmar provedor de CEP, politica de CEP e elegibilidade de cadeirante antes da implementacao definitiva desses adapters.
- [ ] T043 [Plan:11.1] Executar `pnpm --filter backend test`, `pnpm --filter backend typecheck`, `pnpm --filter backend lint` e migrations PostgreSQL.

## Requirement Mapping

| REQ ID | Description | Plan Items | Implementation Evidence |
|---|---|---|---|
| REQ-RF008-01 | Cadastro titular com dados obrigatorios/opcionais e indicadores | 1.1, 2.1, 3.1, 4.1, 9.1 | `Espectador`, `TipoDeficiencia`, DTOs, validators e migration |
| REQ-RF008-02 | Edicao por perfis permitidos, restricao CPF e concorrencia | 4.1, 5.1 | `espectadores.service.ts`, update por `version`, roles e mapper |
| REQ-RF008-03 | Desabilitacao logica preservando cadastro e historico | 2.1, 3.1, 6.1 | `deletedAt`, `ativo=false`, validador remove e auditoria |
| REQ-RF008-04 | Busca por CPF, nome e e-mail com retorno basico mascarado | 8.1 | endpoint especializado, DTO e adapter TypeORM |
| REQ-RF008-05 | Listagem paginada exclusiva a Administrador | 5.1, 8.1 | controller protegido por role, paginacao e filtros |
| REQ-RNF08 | Operacoes auditadas | 7.1 | `AuditoriaPort`, `LogAuditoria` e hooks apos commit |
| REQ-RNF11 | Rastreabilidade de alteracoes e ator | 7.1 | snapshots sanitizados, usuarioId, correlationId e createdAt |
| REQ-LGPD | Proteger tipos de deficiencia na API e auditoria | 5.1, 7.1 | role `DADOS_SENSIVEIS`, mascaramento e sanitizacao |
| REQ-RF005-02 | Preparar consulta operacional sem diagnosticos sensiveis | 10.1 | porta de emissao futura e indicadores booleanos |

## Complexity Tracking

Nenhuma violacao obrigatoria de constituicao foi identificada.

Pendencias externas nao justificam uma arquitetura paralela: consulta de CEP e criterios de cadeirante ficarao em portas e configuracoes, aguardando decisao antes da implementacao final.

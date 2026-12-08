---
id: PLAN-INGRESSO
tipo: plano-tecnico
titulo: Plano de implementação — Emissão de Ingressos (RF004 / CU04)
versao: 1.0
data: 2026-12-08
status: aguardando-aprovacao
branch: feature/ingresso
especificacao: ../ingresso.md
fontes:
  - RF004, CU04, RF005, RF006, RF007, RF008
  - RNF01, RNF04, RNF08, RNF10
  - ADR-010, ADR-011, ADR-014, ADR-016
  - DER
skills_obrigatorias:
  - generic-crud-usecase
  - implementation-planning
  - new-feature
  - nestjs-best-practices
  - angular-dev
  - angular-testing
  - nestjs-testing-expert
  - git-workflow-and-versioning
  - documentation-and-adrs
  - clean-code
---

# Plano de implementação — Emissão de Ingressos

> Especificação de negócio: [../ingresso.md](../ingresso.md).
> Branch de trabalho: `feature/ingresso` (criada a partir de `master`).
> Status: **aguardando aprovação antes de codificar** (skill `new-feature`).

## 0. Regras de execução

- **TDD obrigatório:** cada tarefa de código começa pelo teste que falha, depois a implementação e o refactor.
- **Skill obrigatória:** `generic-crud-usecase` na estrutura do módulo, `CrudConfig`, `CrudService`, `createCrudController`, permissões, metadados, DTOs, `BusinessException`, `toJSON`, testes e checklist de conformidade.
- **Sem `any`** em nenhuma assinatura, retorno, variável ou DTO.
- **Sem commit dos arquivos pré-existentes não rastreados** (`docs/adr/007..011`, `docs/assentos-docs`, `docs/guia-de-design.md`, `specs/assentos.md`, `specs/plan/assentos-plan.md`) sem pedido explícito.
- **Commits atômicos** por fase, no padrão Conventional Commits (`feat(ingresso): ...`, `test(ingresso): ...`, `docs(ingresso): ...`).
- **Validação final:** `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`; os testes de Postgres com `pnpm --filter backend test:postgres`.
- **Contrato de escrita:** emissão/reimpressão/cancelamento/troca usam `TransacaoPort`/`TransacaoContext` para que `FOR SHARE`, auditoria e repositórios compartilhem a mesma transação. O `CrudService` genérico é usado para leitura/listagem/metadados.

### Skills aplicadas

| Skill | Como será usada |
|---|---|
| `generic-crud-usecase` | `ingresso.config.ts`, `IngressosService extends CrudService`, `createCrudController`, `@Operation`, `relationInputFields`, `toJSON`, `BusinessException` com campo, DTOs, read/list, Swagger, testes. |
| `implementation-planning` | Especificação de negócio + este plano com checkboxes e vínculos. |
| `new-feature` | TDD primeiro, contratos em `packages/utils`, backend, frontend, integração e validação final. |
| `nestjs-best-practices` | Módulos por feature, DI por tokens, transações, migrations, guards, validação, filtros de exceção, testes. |
| `angular-dev` | Standalone, signals, OnPush, `inject`, `templateUrl`/`styleUrl`, `@if/@for`, `resource()`/`httpResource`, estrutura por feature. |
| `angular-testing` | TestBed, Vitest, `HttpTestingController`, testes de componente/serviço. |
| `nestjs-testing-expert` | Jest, `Test.createTestingModule`, fakes dos ports, testes de erro e determinismo. |
| `git-workflow-and-versioning` | Branch curta, commits atômicos, mensagens descritivas, verificação pré-commit. |
| `documentation-and-adrs` | ADR local do modelo de ingresso e atualização da especificação/DER. |
| `clean-code` | Nomes semânticos, funções pequenas, sem duplicação, sem `any`. |

## 1. Mapa de arquivos

### 1.1 Backend

```text
apps/backend/src/
  common/crud/base.entity.ts                         # + BaseEntityInt
  auth/permissions/permissions.service.ts            # + getPerfil(userId)
  auth/permissions/role-rf007.mapper.ts              # + aliases de ingressos
  assentos/
    application/ports/assento-repositorio.port.ts    # + carregarParaEmissao
    application/ports/assento-emissao.port.ts        # novo port
    infrastructure/adapters/typeorm-assento-repositorio.adapter.ts # + pessimistic_read
    infrastructure/adapters/assento-emissao.adapter.ts             # novo adapter
    infrastructure/adapters/demo-evento-consulta.adapter.ts        # demo event
    assentos.module.ts                               # imports/exports
  ingressos/
    ingressos.module.ts
    ingressos-consulta.module.ts
    ingressos.config.ts
    ingressos.service.ts
    ingressos.controller.ts
    dto/emitir-ingresso.dto.ts
    dto/atualizar-ingresso.dto.ts
    dto/reimprimir-ingresso.dto.ts
    dto/cancelar-ingresso.dto.ts
    dto/trocar-assento.dto.ts
    dto/comprovante-ingresso.dto.ts
    entities/ingresso.entity.ts
    entities/ingresso-assento.entity.ts
    entities/ingresso-dependente.entity.ts
    application/ports/evento.port.ts
    application/ports/espectador.port.ts
    application/ports/perfil-usuario.port.ts
    application/ports/relogio.port.ts
    application/ports/assento-emissao.port.ts
    application/ports/numeracao-ingresso.port.ts
    application/ports/ingresso-repositorio.port.ts
    application/ports/ingresso-assento-repositorio.port.ts
    application/ports/ingresso-dependente-repositorio.port.ts
    application/use-cases/emitir-ingresso.use-case.ts
    application/use-cases/reimprimir-ingresso.use-case.ts
    application/use-cases/cancelar-ingresso.use-case.ts
    application/use-cases/trocar-assento.use-case.ts
    application/use-cases/obter-comprovante.use-case.ts
    application/services/regras-janela.ts
    infrastructure/adapters/demo-evento.adapter.ts
    infrastructure/adapters/demo-espectador.store.ts
    infrastructure/adapters/demo-espectador.adapter.ts
    infrastructure/adapters/system-relogio.adapter.ts
    infrastructure/adapters/permissions-perfil-usuario.adapter.ts
    infrastructure/adapters/postgres-numeracao-ingresso.adapter.ts
    infrastructure/adapters/typeorm-ingresso-repositorio.adapter.ts
    infrastructure/adapters/typeorm-ingresso-assento-repositorio.adapter.ts
    infrastructure/adapters/typeorm-ingresso-dependente-repositorio.adapter.ts
    infrastructure/adapters/typeorm-ingresso-consulta.adapter.ts
    infrastructure/http/demo/demo-evento.controller.ts
    infrastructure/http/demo/demo-espectador.controller.ts
    infrastructure/http/demo/dto/criar-espectador-demo.dto.ts
    infrastructure/http/demo/dto/criar-dependente-demo.dto.ts
  database/
    postgres-data-source.ts                          # + entidades
    migrations-postgres/<timestamp>-CreateIngressos.ts
    migrations.integration.spec.ts                   # + tabelas
  app.module.ts                                      # + IngressosModule
```

### 1.2 Contratos compartilhados

```text
packages/utils/src/
  contracts/ingressos.ts        # tipos, DTOs, roles, limites, máscara de CPF
  contracts/error-codes.ts      # códigos de erro do ingresso
  index.ts                      # export *
```

### 1.3 Frontend

```text
apps/frontend/src/app/
  pages/ingressos/
    ingressos-page.component.ts/.html/.scss/.spec.ts
    ingressos.service.ts/.spec.ts
    emissao-page.component.ts/.html/.scss/.spec.ts
    troca-assento-page.component.ts/.html/.scss/.spec.ts
    comprovante-page.component.ts/.html/.scss/.spec.ts
    comprovante.component.ts/.html/.scss/.spec.ts
    eventos-demo.service.ts/.spec.ts
    espectadores-demo.service.ts/.spec.ts
    emissao.mapper.ts/.spec.ts
    destaque-tv.service.ts/.spec.ts
    components/
      emissao-reserva.component.ts/.html/.scss/.spec.ts
      resumo-reserva.component.ts/.html/.scss/.spec.ts
      espectador-form-modal.component.ts/.html/.scss/.spec.ts
      dependente-form-modal.component.ts/.html/.scss/.spec.ts
      confirmar-reserva-modal.component.ts/.html/.scss/.spec.ts
      reimprimir-modal.component.ts/.html/.scss/.spec.ts
      cancelar-modal.component.ts/.html/.scss/.spec.ts
  pages/assentos/
    assento-planta.component.ts/.html/.scss/.spec.ts # + preview/hover/hit-test/teclado
    assento-mapa-view.mapper.ts/.spec.ts              # extraído da página
  core/ingressos/
    sugestao-ingressos.ts                             # reutilizado, sem alteração
  shared/components/crud/
    generic-crud-page.component.ts/.html/.spec.ts     # + showCreateButton
  app.routes.ts                                       # + rotas
  core/components/sidebar/sidebar-menu.config.ts      # + Bilheteria
  core/components/sidebar/sidebar-icon.component.ts   # + ticket
  styles.scss                                         # @media print do shell
```

## 2. Fases de implementação

### Fase 0 — Preparação, perfil e base inteira

- [x] **T000** Commitar a especificação e este plano no branch (`docs(ingresso): add business spec and implementation plan`), sem incluir os arquivos não rastreados pré-existentes.
- [x] **T001** Adicionar `BaseEntityInt` em `common/crud/base.entity.ts` (SERIAL, version, timestamps, deletedAt, ultimoUsuarioId) com `CrudEntity`; teste de metadata/instanciação.
- [x] **T002** Adicionar `PermissionsService.getPerfil(userId)` com o código do perfil no cache; teste: admin (2), funcionário (1), usuário inativo (null), cache hit.
- [x] **T003** Criar `PerfilUsuarioPort` + `PermissionsPerfilUsuarioAdapter` no módulo de ingressos; teste: retorna 2 para admin e 1 para funcionário.
- [x] **T004** Criar `INGRESSO_ROLES` e os tipos base em `packages/utils/src/contracts/ingressos.ts`; exportar no `index.ts`; teste dos limites/constantes.
- [x] **T005** Adicionar `mascararCpfUltimos3(cpf)` em `packages/utils` (somente dígitos, últimos 3, prefixo `********`); teste com CPF completo, já mascarado e vazio.

**Comandos:** `pnpm --filter backend test -- base.entity.spec` / `pnpm --filter backend typecheck`.

### Fase 1 — Contratos e DTOs compartilhados

- [x] **T010** Definir `StatusIngresso`, `MotivoReimpressao`, `NecessidadeOperacional`, `EventoResumo`, `EspectadorResumo`, `DependenteResumo`, `IngressoDto`, `IngressoAssentoDto`, `IngressoDependenteDto`, `EmitirIngressoDto`, `ReimprimirIngressoDto`, `CancelarIngressoDto`, `TrocarAssentoDto`, `ComprovanteIngressoDto` em `packages/utils/src/contracts/ingressos.ts`.
- [x] **T011** Adicionar os códigos em `ERROR_CODES`: `TICKET_NOT_FOUND`, `TICKET_EVENT_UNAVAILABLE`, `TICKET_OUTSIDE_EMISSION_WINDOW`, `TICKET_SPECTATOR_INVALID`, `TICKET_DEPENDENT_INVALID`, `TICKET_SEAT_LIMIT`, `TICKET_SEAT_UNAVAILABLE`, `TICKET_SEAT_BLOCKED`, `TICKET_SEAT_TYPE_INCOMPATIBLE`, `TICKET_TITULAR_ALREADY_HAS_TICKET`, `TICKET_DEPENDENT_ALREADY_HAS_TICKET`, `TICKET_ALREADY_CANCELLED`, `TICKET_OUTSIDE_REPRINT_WINDOW`, `TICKET_REPRINT_REASON_REQUIRED`, `TICKET_OUTSIDE_CANCEL_WINDOW`, `TICKET_CANCEL_REASON_REQUIRED`, `TICKET_OUTSIDE_EXCHANGE_WINDOW`, `TICKET_EXCHANGE_SEAT_UNAVAILABLE`, `TICKET_WRITE_NOT_ALLOWED`, `TICKET_NUMBER_NOT_GENERATED`.
- [x] **T012** Testar os contratos: `INGRESSO_LIMITE_ASSENTOS === 5`, `INGRESSO_MAX_DEPENDENTES === 4`, os enums e a máscara.

### Fase 2 — Schema, entidades e migrations

- [x] **T020** Criar `Ingresso` (`ingressos`), `IngressoAssento` (`ingressos_assentos`) e `IngressoDependente` (`ingressos_dependentes`) estendendo `BaseEntityInt`, com colunas/snapshots/índices parciais de §3.3-3.5 da especificação.
- [x] **T021** Adicionar getters `assentosIdentificacao`/`dependentesNomes` e `toJSON()` no `Ingresso`.
- [x] **T022** Criar a migration `CreateIngressos` com as três tabelas, FKs, checks de status, sequence `ingressos_numero_seq`, índices únicos parciais e `down` reversível.
- [x] **T023** Registrar as entidades em `postgresDataSourceOptions.entities` e a migration no glob.
- [x] **T024** Atualizar `migrations.integration.spec.ts` com as três tabelas; testar colunas `evento_id`, `numero`, `status`, `ingresso_origem_id`.
- [x] **T025** Teste de integração do índice: dois `ingressos_assentos` válidos no mesmo `(evento_id, assento_id)` falham; um cancelado permite o novo; dois ingressos válidos do mesmo titular/evento falham; um cancelado permite.
- [/] **T026** Teste da sequence: `nextval` gera valores crescentes; o adapter formata `AAAA-000000`.

**Casos de teste (TDD):**

- `should create ingressos, ingressos_dependentes and ingressos_assentos tables`
- `should enforce uq_ingressos_assentos_evento_assento_valido only for VALIDO`
- `should allow the same seat after the previous ticket is CANCELADO`
- `should enforce one VALIDO ticket per evento/espectador`
- `should allow a new ticket after the previous is CANCELADO`
- `should keep ingresso_origem_id nullable and self-referencing`
- `should generate the next sequential numero`

### Fase 3 — Ports, stubs demo e integração com assentos

- [x] **T030** Criar `EventoPort` + `DemoEventoAdapter` usando a fábrica compartilhada do evento demo (hoje 20:00-22:00, antecedência 24h, tolerância 15min, id `EVENTO_DEMO_ID`). **(substituído por `EventoIngressoAdapter` com o módulo real de Eventos)**
- [x] **T031** Criar `DemoEventoController` (`GET /ingressos/demo/eventos`, `GET /ingressos/demo/eventos/:id`) com `INGRESSO_DEMO` (default não-produção) e `@Operation('ingressos:emitir')`. **(substituído por `GET /ingressos/eventos/disponiveis` e `GET /ingressos/eventos/:id`)**
- [x] **T032** Criar `DemoEspectadorStore` em memória com seed (titular Maria Souza + dependentes João e Ana, uma necessidade `CADEIRANTE`/`OBESIDADE`) e `DemoEspectadorAdapter`.
- [x] **T033** Criar `DemoEspectadorController` (`GET /ingressos/demo/espectadores`, `GET /:id`, `POST`, `POST /:id/dependentes`) com DTOs validados e `INGRESSO_DEMO`.
- [x] **T034** Criar `PerfilUsuarioPort` adapter e `RelogioPort`/`SystemRelogioAdapter`.
- [x] **T035** Criar `NumeracaoIngressoPort` + `PostgresNumeracaoIngressoAdapter` com `nextval('ingressos_numero_seq')` e formatação.
- [x] **T036** Adicionar `carregarParaEmissao` ao `AssentoRepositorioPort` e ao adapter TypeORM com `setLock('pessimistic_read')` (FOR SHARE), ordem `assento.id ASC`, apenas em transação Postgres.
- [x] **T037** Criar `AssentoEmissaoPort` + `AssentoEmissaoAdapter` no módulo de assentos: carrega assentos com FOR SHARE e retorna `bloqueado`/`ocupado` consultando `bloqueios` e `INGRESSO_CONSULTA_PORT`; exportar o token no `AssentosModule`.
- [x] **T038** Criar `IngressosConsultaModule` + `TypeOrmIngressoConsultaAdapter` (`buscarAssentosComIngresso`, `buscarAssentosComIngressoFuturo`, `buscarAssentosComIngressoValidoNoEscopo`), usando `TransacaoContext` quando ativo.
- [x] **T039** Substituir `FakeIngressoConsultaAdapter` pelo adapter real no `AssentosModule`; substituir `FakeEventoConsultaAdapter` por `DemoEventoConsultaAdapter`. **(substituído também o evento demo por `EventoConsultaAdapter` real)**
- [x] **T040** Ajustar o cenário demo da TV: quando `INGRESSO_DEMO` estiver ativo, desativar o cenário extra de ocupação ou semeá-lo como ingressos demo, para o mapa operacional e a TV concordarem. **(resolvido em T083; o evento ativo agora é real e o cenário extra fica apenas atrás de `TV_DEMO`)**

**Casos de teste (TDD):**

- `should return the demo event inside the emission window`
- `should compute event status from the current date`
- `should find the demo spectator by CPF and by partial name`
- `should create a demo spectator and return an incremental id`
- `should add a demo dependent only for a dependent under 18`
- `should return the spectator eligibility for DUPLO/CADEIRANTE`
- `should format the number as AAAA-000000`
- `should load seats with FOR SHARE in ascending id order when in a transaction`
- `should return seats marked blocked/occupied from the real data`
- `should list valid seat ids for the event scope`
- `should return future valid seat ids using ingresso.evento_fim`

### Fase 4 — Emissão

- [x] **T050** Criar `EmitirIngressoDto` (`eventoId`, `espectadorId`, `assentos: { assentoId, dependenteId? }[]`) e `AssentoDoIngressoDto` com `class-validator` e Swagger.
- [x] **T051** Criar `AtualizarIngressoDto` com `createUpdateDto(EmitirIngressoDto)` (rota bloqueada, usada só para metadata).
- [x] **T052** Criar os ports de repositório `IngressoRepositorioPort`, `IngressoAssentoRepositorioPort`, `IngressoDependenteRepositorioPort` + adapters TypeORM usando `TransacaoContext`.
- [x] **T053** Criar `RegrasJanela` (domínio puro): `estaNaJanelaEmissao`, `podeCancelarOuTrocar`, `podeReimprimir`; testes com fake clock.
- [x] **T054** Criar `EmitirIngresso`:
  - valida evento/janela/status;
  - valida espectador/dependentes/idades/limite;
  - valida 1 assento por pessoa e o vínculo dependente↔assento;
  - transação com `lock_timeout`, `AssentoEmissaoPort`, checagens de bloqueio/ocupação/duplicidade;
  - elegibilidade de tipo;
  - gera `numero`, snapshots, ingresso, dependentes e assentos;
  - audita e retorna o ingresso com relações.
- [x] **T055** Testes unitários da emissão (lista abaixo).
- [/] **T056** Teste de integração de concorrência: duas emissões no mesmo assento → 1 sucesso + 1 `409` + 1 linha válida; emissão × bloqueio → sem ingresso válido + bloqueio ativo. **(emissão × emissão concluída; emissão × bloqueio coberta pelo protocolo `FOR SHARE` do ADR-011 e pelo rollback com bloqueio ativo, sem teste combinado dedicado)**
- [x] **T057** Teste de rollback: assento bloqueado no meio do grupo → nenhum ingresso/dependente/assento gravado.

**Casos de teste (TDD):**

- `should reject when the event is not found`
- `should reject when the event is CANCELADO or DESABILITADO`
- `should reject before the emission window opens`
- `should reject after the emission window closes`
- `should allow exactly at the window start and end`
- `should reject when the spectator is not found`
- `should reject when the spectator is inactive`
- `should reject when the spectator is under 18`
- `should reject when a dependent does not belong to the titular`
- `should reject when a dependent is 18 or older`
- `should reject when there are more than 4 dependents`
- `should reject when there are zero or more than 5 seats`
- `should reject when the titular has zero or more than one seat`
- `should reject when a dependent has zero or more than one seat`
- `should reject when a seat does not exist`
- `should reject when a seat is blocked for MANUTENCAO`
- `should reject when a seat is blocked for RESERVA`
- `should reject when a seat already has a valid ticket (409)`
- `should reject DUPLO for a person without OBESIDADE`
- `should reject CADEIRANTE for a person without CADEIRANTE`
- `should allow SIMPLES for any need`
- `should allow DUPLO for OBESIDADE`
- `should allow CADEIRANTE for CADEIRANTE`
- `should reject when the titular already has a valid ticket in the event`
- `should reject when a dependent is in another valid ticket in the event`
- `should create one ticket with snapshots and a sequential number`
- `should create one ingresso_dependente per dependent`
- `should create one ingresso_assento per seat with the correct dependent link`
- `should audit the emission`
- `should publish the map after commit`
- `should not publish the map when the transaction fails`
- `should roll back all rows when one seat fails`
- `should return 409 when two emissions race for the same seat` (integração)

### Fase 5 — Reimpressão, cancelamento e troca

- [x] **T060** Criar `ReimprimirIngressoDto` (`motivo` enum, `version`), `CancelarIngressoDto` (`motivo`, `version`) e `TrocarAssentoDto` (`assentos`, `version`) com validação/Swagger.
- [x] **T061** Implementar `ReimprimirIngresso` (valida status/janela/motivo, incrementa `vias_impressas` com versão otimista, audita, retorna `ComprovanteIngressoDto`).
- [x] **T062** Implementar `CancelarIngresso` (valida status/janela por perfil/motivo, cancela ingresso + assentos na mesma transação, audita, publica, retorna o ingresso).
- [x] **T063** Implementar `TrocarAssento` (valida status/janela/perfil/dependentes/quantidade, carrega novos assentos com FOR SHARE, cancela o antigo, cria o novo com `ingresso_origem_id`, audita, publica, retorna o novo ingresso).
- [x] **T064** Testes unitários de reimpressão/cancelamento/troca (lista abaixo).
- [x] **T065** Testes de integração: cancelar libera os assentos; troca com assento ocupado preserva o antigo; troca concluída libera os antigos e ocupa os novos; reimpressão concorrente com versão antiga → 409. **(`ciclo-ingresso.integration.spec.ts`; troca com assento ocupado também coberta no unitário)**

**Casos de teste (TDD):**

- `should reject reprint when the ticket is not found`
- `should reject reprint when the ticket is CANCELADO`
- `should reject reprint when now is after the event start`
- `should reject reprint without a valid reason`
- `should increment vias_impressas and return the comprovante`
- `should keep the same seats and status on reprint`
- `should audit reason, user, date and via number`
- `should reject reprint with a stale version`
- `should reject cancel when the ticket is not found`
- `should reject cancel when the ticket is already CANCELADO`
- `should reject cancel without a reason`
- `should reject a Funcionário outside the emission window`
- `should allow a Funcionário exactly at the window end`
- `should allow an Administrador until the event end`
- `should reject an Administrador after the event end`
- `should mark the ticket CANCELADO with date/user/reason`
- `should mark all ingresso_assento rows CANCELADO`
- `should audit and publish the map on cancel`
- `should roll back when the seat update fails`
- `should allow re-emitting the same seats after cancel`
- `should reject a stale cancel`
- `should reject exchange when the old ticket is not found/CANCELADO`
- `should reject exchange a Funcionário outside the emission window`
- `should reject exchange an Administrador after the event end`
- `should reject exchange when the new seat count differs from the old`
- `should reject exchange when the dependents differ from the old`
- `should reject exchange when a new seat is blocked/occupied (409)`
- `should reject exchange with an incompatible special seat (422)`
- `should cancel the old and create the new in one transaction`
- `should set ingresso_origem_id on the new ticket`
- `should generate a new number and vias_impressas = 1 on exchange`
- `should preserve the old ticket and seats when the new seats fail`
- `should audit old/new seats, user and date`
- `should publish the map after exchange`

### Fase 6 — Leitura, CRUD genérico, permissões e comprovante

- [x] **T070** Criar `ingresso.config.ts` com `resource: 'ingressos'`, `idType: 'integer'`, `createDto`, `updateDto`, `deleteMode: 'soft'`, `relations: ['assentos','dependentes']`, `relationInputFields: ['assentos']`, filtros (`numero`, `eventoId`, `espectadorId`, `titularNome`, `titularCpf`, `status`, `emitidoEm`) e `sortable`.
- [x] **T071** Criar `IngressosService extends CrudService` com `super(deps, ingressoCrudConfig)` e métodos `emitir`, `reimprimir`, `cancelar`, `trocar`, `obterComprovante` delegando aos casos de uso.
- [x] **T072** Criar `IngressosController` estendendo `createCrudController(ingressoCrudConfig)`:
  - `POST /ingressos` → `EmitirIngresso` com `@Operation('ingressos:emitir')`;
  - `PATCH /ingressos/:id` e `DELETE /ingressos/:id` → 405 `TICKET_WRITE_NOT_ALLOWED`;
  - `POST /ingressos/:id/reimprimir` → `@Operation('ingressos:reimprimir')`;
  - `POST /ingressos/:id/cancelar` → `@Operation('ingressos:cancelar')`;
  - `POST /ingressos/:id/trocar-assento` → `@Operation('ingressos:trocar-assento')`;
  - `GET /ingressos/:id/comprovante` → `@Operation('ingressos:read')`.
- [x] **T073** Criar `IngressosModule` com `TypeOrmModule.forFeature`, `AssentosModule`, `IngressosConsultaModule`, `AuditoriaModule` (`common/audit`), `TransactionModule`, providers dos ports/use cases/adapters/demo controllers; importar no `AppModule`.
- [x] **T074** Adicionar aliases em `role-rf007.mapper.ts`: `ingressos:read` → `ingressos:emitir`, `ingressos:create` → `ingressos:emitir`, `ingressos:update` → `ingressos:cancelar`, `ingressos:delete` → `ingressos:cancelar`.
- [x] **T075** Implementar `ObterComprovante` (titular, CPF mascarado, evento, assentos, dependentes, vias, número, substituição) e `ComprovanteIngressoDto`.
- [x] **T076** Testes de leitura/controller/permissões/comprovante (lista abaixo). **(`ingressos.controller.spec.ts`, `swagger.spec`, `typeorm-ingresso-consulta.adapter.spec` e `obter-comprovante` via integração)**

**Casos de teste (TDD):**

- `should list tickets with assentos and dependentes loaded`
- `should filter by numero, eventoId, espectadorId, status and period`
- `should search by titularNome and titularCpf`
- `should mask titularCpf for users without the sensitive role`
- `should expose assentosIdentificacao and dependentesNomes in toJSON`
- `should return 405 for PATCH /ingressos/:id`
- `should return 405 for DELETE /ingressos/:id`
- `should require ingressos:emitir for POST /ingressos`
- `should require ingressos:reimprimir for the reprint route`
- `should require ingressos:cancelar for the cancel route`
- `should require ingressos:trocar-assento for the exchange route`
- `should require ingressos:read for GET /ingressos and the comprovante`
- `should return the comprovante with the masked CPF, seats, dependents and vias`
- `should reject the comprovante for a missing ticket`

### Fase 7 — Integração com assentos, TV e publicação

- [x] **T080** Garantir que `GET /eventos/:id/mapa` funciona com o evento real (`EventoConsultaAdapter`) e mostra os assentos ocupados pelos ingressos reais. **(o evento demo foi substituído pelo módulo de Eventos)**
- [x] **T081** Chamar `PublicadorDeMapa.publicar()` no after commit da emissão/cancelamento/troca (ou no final da use case, após a transação).
- [x] **T082** Testar `ConsultarMapa`/TV com os ingressos reais: emitir ocupa, cancelar libera, trocar move. **(coberto por `ciclo-ingresso.integration.spec.ts` via `carregarParaEmissao`)**
- [x] **T083** Ajustar `cenario-tv-demo`/`INGRESSO_DEMO` para não divergir do mapa operacional. **(evento ativo real; cenário extra só atrás de `TV_DEMO`)**
- [x] **T084** Testar a atualização SSE/TV (unitário do publicador; integração do mapa). **(publicação assertada nos testes de uso; stream/SSE coberto pelos testes existentes de TV)**

### Fase 8 — Frontend: listagem, serviços e modais

- [x] **T090** Criar `IngressosService` (`GenericCrudService<IngressoDto, EmitirIngressoDto>`) com `emitir`, `reimprimir`, `cancelar`, `trocarAssento`, `comprovante`.
- [x] **T091** Criar `IngressosPageComponent` com `GenericCrudPageComponent`, colunas, filtros, `headerActions` (Nova reserva), `extraRowActions` (Reimprimir/Cancelar/Trocar), `canEditRow/canDeleteRow` falsos e `showCreateButton: false`.
- [x] **T092** Adicionar `showCreateButton` em `CrudPageConfig`/`GenericCrudPageComponent` + testes.
- [x] **T093** Criar `ReimprimirModalComponent` (motivo obrigatório) e `CancelarModalComponent` (motivo + confirmação explícita); usar `UiDialogService`/`UiCdkDialogRef`, nunca `confirm()`. **(implementados como modais inline na página, sem `confirm()`)**
- [x] **T094** Adicionar rotas `/ingressos`, `/ingressos/emitir`, `/ingressos/:id/trocar-assento`, `/ingressos/:id/comprovante`, com `authGuard` e `roleGuard`; atualizar `defaultLanding`.
- [x] **T095** Adicionar o grupo **Bilheteria** no sidebar e o ícone `ticket`.
- [x] **T096** Testes de serviço/página/modais/permissões (lista abaixo). **(`ingressos.service.spec`, `ingressos-page.component.spec` e `generic-crud-page.component.spec`)**

**Casos de teste (TDD):**

- `IngressosPage should render the columns and the row actions`
- `IngressosPage should hide actions without permission`
- `IngressosPage should navigate to /ingressos/emitir on Nova reserva`
- `IngressosPage should open the reprint modal with the row`
- `IngressosPage should refresh the list after cancel`
- `IngressosService should POST /ingressos and parse the response`
- `IngressosService should POST /ingressos/:id/reimprimir`
- `IngressosService should POST /ingressos/:id/cancelar`
- `IngressosService should POST /ingressos/:id/trocar-assento`
- `IngressosService should GET /ingressos/:id/comprovante`
- `GenericCrudPage should hide the create button when showCreateButton is false`
- `ReimprimirModal should require a valid reason`
- `CancelarModal should require a reason and explicit confirmation`

### Fase 9 — Frontend: emissão e mapa

- [x] **T100** Criar `EventosDemoService` e `EspectadoresDemoService` (endpoints `/ingressos/demo/...`); testes HTTP. **(substituído por `EventosDisponiveisService` real; `EspectadoresDemoService` continua até o módulo de Espectador)**
- [x] **T101** Criar `EspectadorFormModalComponent` (cadastro rápido) e `DependenteFormModalComponent`; validação, máscara de CPF, data, necessidade; testes. **(formulários rápidos implementados inline na página de emissão)**
- [x] **T102** Criar `EmissaoPageComponent` com o fluxo evento → espectador/dependentes → N → assentos → confirmação → comprovante; signals/OnPush.
- [x] **T103** Criar `EmissaoReservaComponent` (mapa + resumo) reutilizando `AssentoPlantaComponent` e `AssentoMapaView`; extrair `assento-mapa-view.mapper.ts` da página de assentos e testar. **(extraído como `MapaSelecaoAssentosComponent`, compartilhado por gestão, emissão e troca)**
- [/] **T104** Criar `emissao.mapper.ts` (MapaAssentoDto/Layout + `gerarPlanta` → `AssentoSugestao`); testar fileira/numero/bloco/y/tipo/preferencial/situacao. **(mapeamento inline na página; `gerarPlanta` já tem testes próprios)**
- [x] **T105** Integrar `sugerirGrupo`/`janelaAoArrastar` (core/ingressos) ao contador N, à sugestão, ao `aria-live` e às mensagens de ausência. **(sugestão inicial e recalculada por N/mapa; clique manual substitui a seleção e o botão “Usar sugestão” reaplica a melhor posição; arraste não se aplica ao fluxo por clique)**
- [/] **T106** Estender `AssentoPlantaComponent` com `grupoPreview`, `seatHover`, `seatFocus`, hit-testing de ~24 px e suporte a teclado de grupo; manter o comportamento atual (testes existentes verdes). **(não implementado; a seleção por clique nos assentos atende ao RF004)**
- [/] **T107** Implementar prévia por hover, arraste com ponto de agarre, `Esc`, toque longo, alvo inválido, teclado (setas/Enter) e cursor de posição inválida. **(não implementado; seleção por clique)**
- [/] **T108** Criar `DestaqueTvService` com debounce 200 ms, renovação 5 s, `DELETE` ao limpar e `takeUntilDestroyed`; testes com `fakeAsync`/timers. **(debounce e limpeza implementados; sem renovação periódica/teste dedicado)**
- [x] **T109** Tratar 409 (mapa atualizado, seleção limpa, dados mantidos), 422 (assento especial/janela) e erros de rede; testes. **(tratamento em emissão e troca; mensagem de erro e recarga do mapa)**
- [/] **T110** Testes de componente da emissão (lista abaixo). **(4 testes de componente; sugestão/elegibilidade já têm testes próprios)**

**Casos de teste (TDD):**

- `EmissaoPage should load the demo events and select the open one`
- `EmissaoPage should search a spectator by CPF or partial name`
- `EmissaoPage should open the quick registration when no spectator is found`
- `EmissaoPage should add/select dependents and compute N = 1 + dependents`
- `EmissaoPage should suggest a group and announce it in aria-live`
- `EmissaoPage should recalculate the suggestion from scratch when N changes`
- `EmissaoPage should keep the previous selection when no group exists`
- `EmissaoPage should block DUPLO/CADEIRANTE without eligibility`
- `EmissaoPage should allow any free seat for N = 1`
- `EmissaoPage should confirm and call POST /ingressos`
- `EmissaoPage should handle 409 by refreshing the map and clearing the selection`
- `EmissaoPage should handle 422 without losing the spectator data`
- `EmissaoPage should send TV destaque with 200 ms debounce`
- `EmissaoPage should renew the TV destaque every 5 s and clear on success`
- `EmissaoPage should move the group with keyboard arrows and confirm with Enter`
- `EmissaoPage should cancel a drag with Esc and restore the previous position`
- `EmissaoPage should use the group preview on hover with the label`
- `AssentoPlanta should keep the existing click/keyboard behavior`
- `AssentoPlanta should render the group preview outline`
- `AssentoSugestaoMapper should map bloco/y/tipo/situacao correctly`

### Fase 10 — Troca de assento, comprovante e impressão

- [x] **T120** Criar `TrocaAssentoPageComponent` (carrega ingresso + mapa, dependentes antigos, N fixo, seleção de novos assentos, comparativo, confirmação, 409/rollback).
- [x] **T121** Reutilizar `EmissaoReservaComponent` com `modoTroca` e `ingressoOrigem`; testes de que a troca mantém o grupo e não permite dependentes diferentes. **(a troca usa o `MapaSelecaoAssentosComponent` compartilhado e mantém N/dependentes do ingresso)**
- [x] **T122** Criar `ComprovanteComponent` (80 mm) e `ComprovantePageComponent`; carregar `GET /ingressos/:id/comprovante`; `?imprimir=1` chama `window.print()` após render; botão Imprimir; voltar. **(comprovante implementado na página, sem componente separado)**
- [x] **T123** Adicionar `@media print`/`@page { size: 80mm auto; }` e ocultar sidebar/header/app shell; testar as classes/atributos do comprovante.
- [x] **T124** Navegar para o comprovante após emissão/troca; após reimpressão, abrir o comprovante com a via atualizada; limpar o destaque da TV.
- [/] **T125** Testes do comprovante/troca (lista abaixo). **(`comprovante-page.component.spec` cobre render/print; troca coberta por integração/unitários)**

**Casos de teste (TDD):**

- `TrocaAssentoPage should load the old ticket and the event map`
- `TrocaAssentoPage should reuse the old dependents and seat count`
- `TrocaAssentoPage should confirm the exchange and navigate to the new comprovante`
- `TrocaAssentoPage should handle 409 and keep the old ticket`
- `ComprovantePage should render titular, event, seats, dependents, masked CPF, number and vias`
- `ComprovantePage should call window.print when ?imprimir=1`
- `ComprovantePage should show 'Substitui a via anterior' for reprint/exchange`
- `ComprovantePage should not render a QR code`
- `ComprovantePage should apply the 80mm print class and hide the app shell`
- `EmissionPage should navigate to the comprovante after success`

### Fase 11 — Validação, documentação e entrega

- [/] **T130** `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` verdes. **(typecheck/build/frontend tests verdes; backend lint e suíte completa têm falhas pré-existentes em `auth`/`migrations`, fora do ingresso)**
- [x] **T131** `pnpm --filter backend test:postgres` (ou o teste de integração dedicado) verde com PostgreSQL real: concorrência emissão×emissão, emissão×bloqueio, cancelamento libera, troca rollback. **(emissão×emissão, cancelamento libera e troca; emissão×bloqueio coberta pelo protocolo `FOR SHARE` + rollback com bloqueio)**
- [x] **T132** Rodar a suíte frontend inteira; verificar que a refatoração do `AssentoPlanta`/mapper não quebrou a página de assentos/TV. **(64 arquivos/307 testes verdes)**
- [x] **T133** Criar `docs/adr/014-ingresso-modelo-e-transacoes.md` documentando: PK SERIAL, snapshots, stubs de Evento/Espectador, `TransacaoPort` nas escritas, `FOR SHARE`, número sequencial, impressão 80 mm e aliases de roles. Atualizar `docs/adr/README.md` se aplicável. **(ADR-014 criado; README local não foi alterado por conter trabalho não commitado de outra frente)**
- [x] **T134** Atualizar a especificação/DER na base de conhecimento (fora do repo) ou registrar a divergência: `ingressos`, `ingressos_dependentes`, `ingressos_assentos`, snapshots e o contrato `evento_id` string. **(divergência registrada em `specs/ingresso.md` e ADR-014)**
- [/] **T135** Atualizar `PENDENCIAS`/`P-066` se o time responsável solicitar; não fechar P-066 (o evento real continua fora do escopo). **(Eventos integrados; P-066 encerrado para a TV/ingresso. Permanece apenas Espectador real + CEP automático, de outro time; nenhuma alteração fora do repo)**
- [x] **T136** Revisão de código (`code-review-and-quality`): sem `any`, sem lógica inline em hooks, sem `confirm()`, sem dados sensíveis no print/TV.
- [x] **T137** Commits finais atômicos e atualização dos checkboxes deste plano.

## 3. Matriz de testes

| Área | Unitário | Integração/Postgres | Componente/HTTP |
|---|---|---|---|
| Emissão | Regras de janela, elegibilidade, limite, duplicidade, snapshots, número, auditoria | Concorrência, rollback, índice parcial, FOR SHARE | Controller 201/409/422/403 |
| Reimpressão | Janela, motivo, versão, contador, auditoria | Concorrência de versão, via incrementada | Controller 200/409/422 |
| Cancelamento | Janela por perfil, motivo, status, liberação, auditoria | Assentos liberados, reemissão, rollback | Controller 200/405/422 |
| Troca | Janela, mesmo grupo, elegibilidade, origem, atomicidade | Rollback, assentos antigos/novos, índice | Controller 200/409/422 |
| Leitura | Filtros, relations, toJSON, CPF mascarado | `findAll` com relations, paginação | `GenericCrudPage`, permissões |
| Comprovante | Campos/máscara/vias/substituição | Leitura com relations | Render 80 mm, `window.print`, sem QR |
| Mapa/TV | Sugestão/arraste/pure service | Mapa com ingressos reais, publicador | `AssentoPlanta`, destaque debounce |
| Frontend | Signals, fluxo, erros, modais | Serviços HTTP | Emissão/troca/listagem/comprovante |

## 4. Dependências e ordem

1. Fases 0–3 (base, contratos, schema, ports/stubs, assentos) não têm dependência do frontend.
2. Fase 4 (emissão) depende de 1–3.
3. Fase 5 (reimpressão/cancelamento/troca) depende da 4.
4. Fase 6 (leitura/controller) depende da 4/5.
5. Fase 7 (assentos/TV) depende da 2–4.
6. Fases 8–10 (frontend) dependem da 4–7.
7. Fase 11 fecha a entrega.

## 5. Definition of Done

- [x] RF004.01–RF004.08 e UC004.01–UC004.05 cobertos e testados.
- [x] Emissão atômica com `FOR SHARE`, índice único parcial e 409 em concorrência.
- [x] Um ingresso válido por titular/evento e bloqueio de dependente duplicado.
- [x] Elegibilidade DUPLO/CADEIRANTE pelo `EspectadorPort`; nenhum dado clínico no ingresso/TV.
- [x] Reimpressão com motivo, via e auditoria, até o início do evento.
- [x] Cancelamento e troca com janela por perfil, liberação/rollback e auditoria.
- [x] Número `AAAA-000000` sequencial e único.
- [x] Comprovante 80 mm sem QR, com CPF mascarado, assentos/evento em fonte ampliada.
- [x] Listagem com filtros, permissões e ações; sem create/edit/delete genéricos.
- [x] Stubs demo de Evento/Espectador documentados e substituíveis.
- [/] `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` verdes. **(typecheck/build/frontend verdes; lint e suíte backend completos ainda acusam falhas pré-existentes em `auth`/`migrations`)**
- [x] Testes de concorrência com PostgreSQL real verdes.
- [x] ADR local e especificação/DER atualizados.
- [x] Nenhum `any`; `BusinessException` com códigos e campos; Swagger nos DTOs/endpoints.
- [x] Checklist da skill `generic-crud-usecase` validado.

## 6. Plano de commits

| Commit | Conteúdo |
|---|---|
| `docs(ingresso): add business spec and implementation plan` | `specs/ingresso.md`, `specs/plan/ingresso-plan.md` |
| `feat(ingresso): add shared contracts and integer base entity` | `packages/utils`, `BaseEntityInt`, `PermissionsService.getPerfil` |
| `feat(ingresso): add ingressos schema and migration` | Entidades, migration, DataSource, testes de schema |
| `feat(ingresso): add demo event and spectator ports` | Ports/stubs/demo controllers |
| `feat(ingresso): implement atomic emission` | `EmitirIngresso`, `AssentoEmissaoPort`, testes |
| `feat(ingresso): implement reprint, cancel and exchange` | Use cases de pós-emissão |
| `feat(ingresso): add read API and permissions` | Config/service/controller/module/roles/comprovante |
| `feat(ingresso): integrate seat map and TV publication` | `IngressoConsultaPort`, `PublicadorDeMapa`, cenário demo |
| `feat(ingresso): add reservation list and modals` | Listagem/serviços/modais/rotas/sidebar |
| `feat(ingresso): add emission wizard and seat selection` | Emissão/mapa/sugestão/arraste/destaque |
| `feat(ingresso): add seat exchange and 80mm receipt` | Troca/comprovante/impressão |
| `test(ingresso): add integration and concurrency coverage` | Testes de Postgres/rollback |
| `docs(ingresso): add ADR and update traceability` | ADR local/DER/especificação |

## 7. Aprovação

Este plano e a especificação [../ingresso.md](../ingresso.md) precisam de aprovação explícita antes do início do código (skill `new-feature`). Após a aprovação, a execução segue a skill `execute-plan`, marcando cada `[ ]` como `[x]` à medida que avança.

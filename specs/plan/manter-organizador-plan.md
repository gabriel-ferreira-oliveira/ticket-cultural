# Implementation Plan: RF010 - Manter Organizador

**Date**: 2026-12-08
**Spec**: Prompt RF010 + decisoes funcionais fornecidas pelo solicitante

## Summary

Implementar o módulo completo de Manter Organizador preservando o CRUD genérico já adotado pelo projeto, incluindo persistência, migrations, seed idempotente da SECULT, cadastro, edição, listagem, busca, desabilitação e reativação.

Cada Evento passa a ter vínculo obrigatório com um Organizador ativo no momento do cadastro ou alteração. Eventos existentes mantêm o vínculo atual, inclusive quando o Organizador correspondente seja desabilitado. Organizadores desabilitados deixam de aparecer como opção para novos vínculos.

## Technical Context

- **Language/Version**: TypeScript 5.x
- **Backend**: NestJS 11, TypeORM, PostgreSQL
- **Frontend**: Angular 20/21, Standalone Components, Signals, Reactive Forms, Tailwind CSS
- **Shared contracts**: `packages/utils`
- **Persistence**: PostgreSQL com migrations TypeORM; `BaseEntity`, `VersionColumn`, `DeleteDateColumn`
- **Authorization**: JWT, `JwtAuthGuard`, `@Operation(resource:acao)`, catálogo dinâmico de roles
- **Architecture**: CRUD genérico reutilizável no backend e frontend, com casos de uso específicos apenas para integrações que exigem regra própria
- **Testing**: Jest no backend e Vitest no frontend

## Constitution Check

- **Clean Architecture**: PASS - novas regras permanecem no módulo de Organizador e na integração com Evento; persistência fica nos adapters.
- **Generic CRUD**: PASS - o módulo deve estender `CrudService` e `createCrudController`; exceções específicas devem ser hooks nomeados ou casos de uso dedicados.
- **No `any`**: PASS - todas as alterações devem manter tipagem forte.
- **Standalone Angular**: PASS - tela nova como componente standalone usando o CRUD genérico.
- **Design System**: PASS - formulário, tabela, filtros, toast e confirmação usam os componentes existentes.
- **Preserve behavior**: PASS - nenhuma rota, entidade ou regra existente será removida ou modificada além da integração planejada de Organizador em Evento.
- **Database migrations**: PASS - alterações PostgreSQL devem ser feitas por migration versionada, sem depender de `synchronize`.

## Applied Guidelines

- **Generic CRUD**: DTOs com metadados, configuração declarativa, hooks privados nomeados, soft delete, locking otimista e roles de CRUD.
- **NestJS/TypeORM**: `class-validator`, `BusinessException`, transações, índices únicos parciais e adapter de persistência.
- **Angular generic CRUD**: metadados para formulário/filtros, componentes design-system, sinais, loading global e `ToastService`.
- **Permissions**: registro automático das novas roles no catálogo e sincronização com perfis existentes.
- **Data migration**: backfill seguro de Eventos existentes para a SECULT.

Nenhum guideline de migração de framework é aplicável; as mudanças são nativas da arquitetura NestJS/Angular já usada no projeto.

## Implementation Steps

### Step 1: Contracts and requirements
- **Requirements**: REQ-001, REQ-002, REQ-003, REQ-011
- **Design inputs**: `BaseEntity`, contratos compartilhados, metadados CRUD e padrão de DTO
- **Description**:
  - Definir o contrato público de Organizador com `id`, `nome`, `sigla`, `contato`, `email`, `ativo`, `version`, `createdAt`, `updatedAt`, `deletedAt` e `ultimoUsuarioId`.
  - Tratar `contato` como telefone, conforme decisão funcional.
  - Adicionar metadados de formulário e filtros necessários.
  - Definir mensagens publicadas pela API para duplicidade, obrigatório, not found e desabilitado, incluindo as mensagens previstas no RF010.

### Step 2: Persistence and migration
- **Requirements**: REQ-001, REQ-002, REQ-005, REQ-006, REQ-007, REQ-008, REQ-012
- **Design inputs**: diagrama Organizador/Eventos, [evento.entity.ts](../apps/backend/src/evento/entities/evento.entity.ts), migrations PostgreSQL
- **Description**:
  - Criar a entidade `Organizador` estendendo `BaseEntity`.
  - Criar migration que cria a tabela `organizadores`, índices únicos ativos para nome, sigla e e-mail e dados base da SECULT.
  - Acrescentar o vínculo obrigatório em Evento sem invalidar registros existentes.
  - Mapear a propriedade do domínio para `id_organizador` na coluna SQL e carregar a relação no TypeORM.
  - Criar estratégia de backfill: inserir ou reutilizar SECULT e atribuir essa organização aos Eventos existentes sem vínculo.
  - Tornar a FK `RESTRICT` ou equivalente para impedir exclusão física e permitir histórico.

### Step 3: Backend CRUD and rules
- **Requirements**: REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-009, REQ-010, REQ-011
- **Design inputs**: `CrudService`, `CrudConfig`, `BusinessException`, `AllExceptionsFilter`, `EntityStatus`
- **Description**:
  - Criar `OrganizadorModule`, entidade, DTOs, configuração CRUD, service, controller e adapter necessários.
  - Estender o CRUD genérico e registrar hooks privados nomeados para validar nome, sigla e e-mail.
  - Implementar soft delete com `ativo=false` e `deletedAt` preenchido.
  - Implementar endpoint de reativação que restaura `ativo=true` e `deletedAt=null`, validando unicidades antes de persistir.
  - Implementar listagem ativa por padrão e listagem exclusiva de desabilitados.
  - Permitir busca por nome, sigla e e-mail, mantendo os demais operadores esperados pelo CRUD genérico.
  - Registrar roles CRUD para `organizadores:*`.

### Step 4: Evento integration
- **Requirements**: REQ-007, REQ-008, REQ-012
- **Design inputs**: DTO e use cases de Evento, repository de Evento, ingressos/assentos que dependem de Eventos
- **Description**:
  - Exigir `id_organizador` em criação de Evento e manter o vínculo em edição.
  - Validar que o Organizador existe, não está desabilitado e não possui soft delete na criação de vínculo.
  - Adicionar o Organizador aos metadados e filtros somente após o endpoint de opções estar disponível.
  - Preservar o vínculo em qualquer Evento já criado quando o Organizador for desabilitado.
  - Impedir que o formulário/adapter ofereça Organizador desabilitado em novos vínculos.

### Step 5: Frontend integration
- **Requirements**: REQ-001, REQ-003, REQ-004, REQ-005, REQ-006, REQ-009, REQ-010, REQ-011
- **Design inputs**: Design System UEG, `GenericCrudPageComponent`, `GenericCrudService`, sidebar e rotas
- **Description**:
  - Criar página `OrganizadoresPageComponent` baseada no `GenericCrudPageComponent`.
  - Criar serviço frontend estendendo `GenericCrudService<OrganizadorDto>`.
  - Adicionar rota privada e item de menu visível conforme `organizadores:read`.
  - Exibir nome, sigla, contato/telefone, e-mail e status desabilitado/ativo.
  - Disponibilizar alternância explícita entre "Ativos" e "Somente desabilitados".
  - Reforçar limites de nome (50), sigla (5), e-mail válido e campos obrigatórios no formulário.
  - Usar toast para sucesso e banner/campo de erro para erros de API.
  - Exibir confirmação antes da desabilitação e feedback claro ao ativar.
  - Garantir que o Organizador desabilitado não seja enviado como opção em criação/edição de Evento.

### Step 6: Seed and permissions
- **Requirements**: REQ-008, REQ-009
- **Design inputs**: `SeedService`, `RolesCatalog`, sincronização de Perfis
- **Description**:
  - Criar SECULT no seed de forma idempotente.
  - Definir no seed nome, sigla, contato/telefone e e-mail da SECULT quando esses dados forem fornecidos por configuração ou valor institucional confirmado.
  - Registrar todas as ações usadas pela API no `RolesCatalog`.
  - Garantir que somente o Administrador efetivo recebe e mantém o acesso por meio da matriz/perfil existente.
  - Executar sincronização de roles sem conceder permissões residuais a perfis antigos.

### Step 7: Verification and regression
- **Requirements**: REQ-001–REQ-013
- **Design inputs**: padrões Jest/Vitest, migrations PostgreSQL, fluxos de Evento e Emissão
- **Description**:
  - Testar todas as regras críticas no backend.
  - Testar DTO, filtros, metadados, listagem ativa/desabilitada e reativação no frontend.
  - Validar migrations em banco vazio e em banco com Eventos existentes.
  - Validar que as operações existentes de Evento, Assento, Emissão, TV e Dashboard não sofrem regressão.

## Project Structure

```text
apps/backend/src/
  organizadores/
    organizador.entity.ts
    organizador.config.ts
    organizadores.service.ts
    organizadores.controller.ts
    organizadores.module.ts
    dto/
    infrastructure/
  evento/
    entities/evento.entity.ts
    dto/create-evento.dto.ts
    dto/update-evento.dto.ts
  database/
    migrations-postgres/
    seed/seed.service.ts

apps/frontend/src/app/
  pages/organizadores/
    organizadores-page.component.ts
    organizadores.service.ts
  app.routes.ts
  core/components/sidebar/sidebar-menu.config.ts

packages/utils/src/contracts/
  organizadores.ts
  entities.ts
```

## Testing Strategy

- **appType**: mixed; API NestJS protegida por JWT + SPA Angular.
- **Critical user journeys**:
  1. Administrador cadastra Organizador válido.
  2. Sistema rejeita nome, sigla ou e-mail duplicado.
  3. Sistema rejeita campos obrigatórios e limites inválidos.
  4. Administrador busca, lista ativos, desabilita e ativa um Organizador.
  5. Organizador desabilitado permanece vinculado ao Evento existente.
  6. Organizador desabilitado não aparece como opção em Evento novo ou novo vínculo.
- **primaryValidationStack**:
  - Backend: Jest + PostgreSQL real via docker-compose.
  - Frontend: Vitest + Angular TestBed.
- **fallbackMatrix**:
  - PostgreSQL indisponível: testes unitários com mocks do repository; não substitui a validação de migration/FK.
  - Browser tooling indisponível: validação por testes de componente/HTTP HTTP; revisar rotas e menu manualmente.
- **Environment requirements**: Node/pnpm, Docker para PostgreSQL e migrations; variáveis `DB_*`.
- **Test data strategy**: usar UUIDs únicos, rodar migrations antes dos testes e isolar registros por transação/limpeza controlada.
- **Acceptance criteria**:
  - Todas as migrations aplicam e revertem corretamente.
  - Nenhum requisito REQ-001–REQ-013 fica sem teste ou evidência.
  - Nenhuma alteração quebra build, typecheck ou suites existentes.
  - Organizador desabilitado não pode receber novo vínculo.
  - Mensagens e comportamentos definidos ficam consistentes entre API e frontend.

## Phase 1: Setup

- [ ] T001 [Plan:1.1] Criar o contrato compartilhado `OrganizadorDto` em `packages/utils/src/contracts/organizadores.ts`.
- [ ] T002 [Plan:1.1] Exportar e registrar o contrato de Organizador em `packages/utils/src/contracts/entities.ts` e no barrel exports correspondente.
- [ ] T003 [P] [Plan:1.1] Definir constantes de limites e mensagens institucionais do módulo em arquivos do backend compartilhados pelo módulo.

## Phase 2: Foundational

- [ ] T004 [Plan:2.1] Criar `apps/backend/src/organizadores/organizador.entity.ts` estendendo `BaseEntity`, com nome, sigla, contato, e-mail, status ativo e metadados da entidade.
- [ ] T005 [Plan:2.1,2.2] Criar migration PostgreSQL em `apps/backend/src/database/migrations-postgres/` para tabela `organizadores`, índices únicos parciais e SECULT seedada.
- [ ] T006 [Plan:2.2] Atualizar `apps/backend/src/database/postgres-data-source.ts` para registrar `Organizador`.
- [ ] T007 [Plan:2.2] Atualizar a migration de forma reversível para adicionar `id_organizador` em `eventos`, backfillar Eventos existentes com SECULT e criar FK.
- [ ] T008 [Plan:2.1,6.1] Tornar o seed da SECULT idempotente em `apps/backend/src/database/seed/seed.service.ts`.
- [ ] T009 [Plan:3.1] Criar `apps/backend/src/organizadores/organizador.config.ts` com filtros, busca, ordenação e metadados CRUD.
- [ ] T010 [Plan:3.1] Criar DTOs de criação e atualização em `apps/backend/src/organizadores/dto/` com campos obrigatórios, limites e e-mail válido.

## Phase 3: US1 - Manter Organizador

- [ ] T011 [US1] [Plan:3.1] Criar `apps/backend/src/organizadores/organizadores.service.ts`, estendendo `CrudService`, com hooks privados de unicidade e normalização.
- [ ] T012 [US1] [Plan:3.1] Implementar validações exclusivas para nome, sigla e e-mail em `validarNomeUnicoCreate/Update`, `validarSiglaUnicaCreate/Update` e `validarEmailUnicoCreate/Update`.
- [ ] T013 [US1] [Plan:3.1] Criar `apps/backend/src/organizadores/organizadores.controller.ts` a partir de `createCrudController` e endpoints customizados necessários.
- [ ] T014 [US1] [Plan:3.1] Criar `apps/backend/src/organizadores/organizadores.module.ts` e registrar o módulo em `apps/backend/src/app.module.ts`.
- [ ] T015 [US1] [Plan:3.1,5.1] Criar listagem ativa padrão e listagem exclusiva de desabilitados no backend.
- [ ] T016 [US1] [Plan:3.1] Implementar desabilitação por soft delete com `ativo=false`, `deletedAt` e `ultimoUsuarioId`.
- [ ] T017 [US1] [Plan:3.1] Implementar reativação com restauração de `deletedAt=null`, `ativo=true` e validação das três unicidades.
- [ ] T018 [US1] [Plan:3.1,3.2] Mapear mensagens de `Organizador não encontrado`, `Organizador desabilitado`, criação e alteração bem-sucedidas.
- [ ] T019 [US1] [Plan:3.1] Implementar busca por nome, sigla e e-mail nos filtros rápidos e avançados.

## Phase 4: US2 - Integrar Evento

- [ ] T020 [US2] [Plan:4.1] Acrescentar `id_organizador` ao DTO e aos metadados de Evento em `apps/backend/src/evento/dto/`.
- [ ] T021 [US2] [Plan:4.1] Adicionar relacionamento obrigatório `ManyToOne` em `apps/backend/src/evento/entities/evento.entity.ts`.
- [ ] T022 [US2] [Plan:4.1] Validar existência e atividade do Organizador nos casos de uso de criação e edição de Evento.
- [ ] T023 [US2] [Plan:4.1] Atualizar transferências e repository de Evento em `apps/backend/src/evento/utils/` e `apps/backend/src/evento/infrastructure/`.
- [ ] T024 [US2] [Plan:4.1] Exibir Organizador ativo nas opções do formulário e filtros de Evento.
- [ ] T025 [US2] [Plan:4.1] Garantir preservação do vínculo em soft delete e impedir alteração para organizador desabilitado.

## Phase 5: US3 - Interface Administrativa

- [ ] T026 [US3] [Plan:5.1] Criar o contrato frontend `OrganizadorDto` em `packages/utils/src/contracts/organizadores.ts` ou equivalente já compartilhado.
- [ ] T027 [US3] [Plan:5.1] Criar `apps/frontend/src/app/pages/organizadores/organizadores.service.ts` estendendo `GenericCrudService`.
- [ ] T028 [US3] [Plan:5.1] Criar `apps/frontend/src/app/pages/organizadores/organizadores-page.component.ts/html/scss` usando `GenericCrudPageComponent`.
- [ ] T029 [US3] [Plan:5.1] Adicionar alternância de listagem ativa/desabilitada à página sem perder paginação e filtros.
- [ ] T030 [US3] [Plan:5.1] Adicionar coluna de status e ações de desabilitar/ativar conforme a role efetiva.
- [ ] T031 [US3] [Plan:5.1] Configurar limites e validações de nome, sigla, telefone/contato e e-mail no formulário.
- [ ] T032 [US3] [Plan:5.1] Adicionar rota e guarda em `apps/frontend/src/app/app.routes.ts`.
- [ ] T033 [US3] [Plan:5.1] Adicionar item no menu e visibilidade por role em `apps/frontend/src/app/core/components/sidebar/sidebar-menu.config.ts`.
- [ ] T034 [US3] [Plan:5.1] Integrar toasts, confirmação, loading e erros de campo do padrão existente.

## Phase 6: Authorization and catalog

- [ ] T035 [Plan:6.1] Registrar e sincronizar roles `organizadores:create`, `read`, `update`, `delete` e `activate`, caso adotadas pelo desenho final.
- [ ] T036 [Plan:6.1] Confirmar que Administrador recebe todas as roles e Funcionário não recebe manutenção de Organizador.
- [ ] T037 [P] [Plan:6.1] Adicionar a role correspondente aos testes de perfil e permissões.

## Phase 7: Polish and cross-cutting validation

- [ ] T038 [Plan:7.1] Adicionar testes backend de criação, unicidade, limite, desabilitação, reativação e vínculo com Evento.
- [ ] T039 [Plan:7.1] Adicionar testes de migration/backfill em banco PostgreSQL.
- [ ] T040 [Plan:7.1] Adicionar testes frontend de página, service, formulário e alternância ativo/desabilitado.
- [ ] T041 [Plan:7.1] Executar build/typecheck/lint/testes dos apps afetados.
- [ ] T042 [Plan:7.1] Verificar regressões em Evento, Assento, Emissão, Dashboard e TV.
- [ ] T043 [Plan:7.1] Atualizar a documentação diretamente relacionada à arquitetura e aos contratos.

## Requirement Mapping

| REQ ID | Description | Plan Items | Implementation Evidence |
|--------|-------------|------------|-------------------------|
| REQ-001 | Cadastrar, editar e validar Nome, Sigla, Contato/telefone e E-mail obrigatórios | 1.1, 2.1, 3.1, 5.1 | Organizador entity/DTO, config, page/form |
| REQ-002 | Nome, Sigla e E-mail únicos | 2.1, 3.1 | índices parciais e hooks privados do service |
| REQ-003 | Qualquer domínio de e-mail válido e contato tratado como telefone | 1.1, 3.1, 5.1 | DTO `@IsEmail`, contato/telefone obrigatório |
| REQ-004 | Sigla com máximo de 5 caracteres; Nome com máximo de 50 caracteres | 1.1, 3.1, 5.1 | `MaxLength`, metadata e formulário |
| REQ-005 | Desabilitação por soft delete e visibilidade do estado desabilitado | 2.1, 3.1, 5.1 | `deletedAt`, `ativo=false`, badge/status |
| REQ-006 | Organizador desabilitado pode ser ativado novamente | 3.1, 5.1 | endpoint de ativação e restauração de `deletedAt/ativo` |
| REQ-007 | Eventos continuam vinculados a Organizadores desabilitados | 2.2, 4.1 | FK atual e preservação de entidade/relacionamento |
| REQ-008 | Organizador desabilitado não aparece em opções de novos vínculos | 4.1, 5.1 | filtro no endpoint de opções e lista ativa do frontend |
| REQ-009 | Somente Administrador pode manter Organizadores | 6.1 | roles `organizadores:*` e guards |
| REQ-010 | Listagem ativa por padrão; desabilitados são uma listagem exclusiva alternada | 3.1, 5.1 | endpoint/list mode ativo/desabilitado |
| REQ-011 | Mensagens específicas de CRUD solicitadas | 1.1, 3.1, 5.1 | `BusinessException`, toasts e tratamento de campos |
| REQ-012 | SECULT criada por seed e vínculos existentes migrados para ela | 2.2, 6.1 | migration/backfill e seed idempotente |
| REQ-013 | Busca por Nome, Sigla e E-mail | 3.1, 5.1 | filtros quick/advanced e metadados |

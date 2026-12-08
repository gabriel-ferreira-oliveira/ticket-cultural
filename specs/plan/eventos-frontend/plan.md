# Plano de implementação: rota de Eventos no frontend

**Escopo:** rota administrativa `/eventos` e integração com os endpoints CRUD existentes.  
**Base:** solicitação do usuário e leitura do frontend/backend atuais.  
**Status:** implementação concluída; testes, typecheck e builds passaram. A verificação runtime dos endpoints está bloqueada porque o PostgreSQL local (127.0.0.1:5433) não está disponível.

## Resumo

Implementar a tela de Eventos reutilizando `GenericCrudPageComponent`, `GenericCrudService`, `SmartFilterBarComponent`, formulários por metadados, tabela e paginador existentes. A tela deve declarar apenas os dados específicos de apresentação do recurso (título, colunas e rótulos); os filtros e os schemas de criação/edição devem vir de `GET /eventos/meta`.

O backend já registra a rota base com operações genéricas: `POST /eventos`, `GET /eventos`, `GET /eventos/:id`, `PATCH /eventos/:id` e `DELETE /eventos/:id?version=...`. `eventoCrudConfig.deleteMode` é `soft`. Há, porém, bloqueios para o comportamento prometido: os filtros `like` chegam ao adaptador sem o operador e são aplicados como igualdade; os metadados ativos de organizador apontam para um endpoint ausente; categoria e sua relação não existem no módulo; e o DTO efetivamente usado pela rota não tem metadados de formulário que expressem adequadamente datas e campos calculados.

### Estado atual observado

- Não há página, serviço de CRUD nem rota frontend `/eventos`; a rota `dashboard/eventos/:eventId` é detalhe analítico, não cadastro.
- `GenericCrudService` já serializa paginação, ordenação, filtros, consulta individual, criação, edição e exclusão com versão.
- `GenericCrudPageComponent` já carrega metadados, abre formulários genéricos, aplica permissões `recurso:ação` e atualiza a tabela após operações.
- `SmartFilterBarComponent` constrói filtros a partir do metadado retornado pelo backend e carrega opções de `optionsEndpoint`; hoje erros ao carregar opções são ignorados.
- Existe `EventosService` temporário em `pages/assentos/eventos.service.ts`, que retorna uma lista vazia e não implementa a rota administrativa.
- `EventoController` usa `createCrudController(eventoCrudConfig)`. A entidade tem título, descrição, datas, status, versionamento e exclusão lógica.
- `evento.config.ts` declara `titulo` e `descricao` como filtros rápidos `like`; também anuncia `organizadorId` com `/organizador`, mas esse recurso e a relação não foram encontrados. Não há filtro/campo de categoria no módulo.
- A tabela genérica identifica o registro para confirmação usando `nome` e informa que a exclusão é irreversível, incorreto para Eventos (identificados por `titulo` e removidos logicamente).

## Requisitos

| REQ ID | Requisito |
|---|---|
| REQ-001 | Disponibilizar `/eventos` para usuários autenticados com `eventos:read`, incluindo entrada de menu coerente com as permissões. |
| REQ-002 | Listar Eventos com paginação/ordenação e busca textual livre em `titulo` e `descricao`, usando os filtros publicados pela API. Filtros simultâneos seguem a combinação AND já usada pelo parser da API. |
| REQ-003 | Obter schemas e filtros da API; formulário e filtros devem aceitar novos campos/opções sem componentes exclusivos para organizador ou categoria. |
| REQ-004 | Criar, buscar por id, editar e excluir usando os endpoints base e os metadados existentes; respeitar versionamento otimista e permissões por operação. |
| REQ-005 | Tratar exclusão como soft delete, exibir confirmação precisa e remover o registro da listagem após sucesso; itens excluídos não devem voltar na consulta padrão. |
| REQ-006 | Não exibir filtros ou campos de organizador/categoria como funcionais antes de existirem endpoint de opções, relação e contrato no backend; habilitá-los depois apenas por metadados. |
| REQ-007 | Cobrir a rota, serialização dos filtros, operações CRUD, erros, estados de carregamento/vazio e permissões com os testes existentes do projeto. |

## Contexto técnico

- **Stack:** Angular 21, TypeScript, Signals, RxJS, TailwindCSS v4, Vitest; API NestJS com TypeORM.
- **Padrão da tela:** componentes standalone e serviços; nenhuma implementação de formulário ou tabela específica para Eventos.
- **Contrato CRUD:** `/eventos`, metadados em `/eventos/meta`, payload de edição com `version`, exclusão via query `version`.
- **Filtros:** `titulo__like` e `descricao__like`; o frontend deve enviar os operadores divulgados nos metadados e não reproduzir filtros localmente sobre apenas a página carregada.
- **Data/hora:** os campos da API são timestamps. O formulário genérico hoje mapeia `date` para `input[type=date]`; a implementação precisa preservar horário e timezone no fluxo de formulário.
- **Organizador/categoria:** dependências externas não entregues nesta etapa. Metadados do backend são a única fonte da verdade para exibição; não criar listas mockadas nem chamadas fixas do frontend.
- **Segurança:** `roleGuard('eventos:read')` protege navegação e `GenericCrudPageComponent` controla create/update/delete com as roles correspondentes. Confirmar que o catálogo/seed de permissões reconhece `eventos:*`.

## Verificação de princípios e diretrizes

- **Arquitetura/AGENT.md:** aderente ao CRUD genérico, Angular standalone, Signals e Design System existente.
- **Constituição:** não foi localizado `constitution.md`; manter as decisões alinhadas a `AGENT.md` e `specs/arquitetura.md`.
- **Skills a aplicar na execução:** `angular-testing`, `tailwind-design-system`, `clean-code`; para os ajustes necessários de contrato/backend, `generic-crud-usecase` e `nestjs-testing-expert`.
- **Guidelines de migração:** nenhuma aplicável (não há migração de framework/plataforma nesta tarefa).
- **Escopo:** CRUD administrativo da rota base `/eventos`; endpoints de mapa, assentos e destaque permanecem fora desta entrega.

## Etapas de implementação

### Fase 1 — Alinhar contrato e busca da API

**Requisitos:** REQ-002, REQ-003, REQ-004, REQ-005, REQ-006

**1.1 — Corrigir o contrato de metadados de formulário**

Anotar o DTO realmente usado (`apps/backend/src/evento/dto/create-evento.dto.ts`) com `@FormFieldMeta` e metadados completos para os campos editáveis. Não usar `BaseManagedUserDto`/`ManagedEventoDto` como fonte enquanto não estiverem conectados à rota. Campos de data/hora devem declarar um tipo suportado pelo formulário que preserve horário; `status`, calculado pelo backend, deve ser somente leitura ou omitido do payload conforme o contrato validado. Incluir testes do schema de `/eventos/meta` e do formulário de criação/edição.

- [x] T001 [Plan:1.1] Anotar `CreateEventoDto`/`UpdateEventoDto` em `apps/backend/src/evento/dto/create-evento.dto.ts` e testar os schemas de formulário em `apps/backend/src/evento/dto/evento.dto.spec.ts`.

**1.2 — Fazer `like` funcionar na listagem de Eventos**

Atualizar `EventoCrudListaLeituraAdapter` e a leitura do repositório para respeitar `operator` dos filtros (incluindo `like` case-insensitive para título/descrição), paginação, ordenação e total de resultados. Preferir reaproveitar a lógica comum de query CRUD em vez de manter semântica paralela baseada em `Repository.find()` e igualdade exata. Garantir que o filtro padrão exclui `deletedAt` preenchido. Testar título, descrição, combinação dos dois, página/total e exclusão lógica.

- [x] T002 [Plan:1.2] Aplicar operadores, paginação, total e exclusão lógica na leitura de Eventos em `apps/backend/src/evento/infrastructure/adapters/evento-crud-lista-leitura.adapter.ts` e `apps/backend/src/evento/infrastructure/typeorm-evento-repositorio.adapter.ts`; cobrir em `apps/backend/src/evento/infrastructure/typeorm-evento-repositorio.adapter.spec.ts`.

**1.3 — Publicar somente filtros com contrato executável**

Remover de `eventoCrudConfig` ou não publicar `organizadorId` enquanto `/organizador` e a relação real não existirem. Não incluir categoria até haver recurso de opções e relação implementados. Quando esses contratos estiverem disponíveis, adicioná-los à configuração do backend com `optionsEndpoint`, chaves de valor/rótulo, `relationField` e operadores válidos. O frontend deverá renderizar a extensão pela metadata sem alterações condicionais por nome do campo.

- [x] T003 [Plan:1.3] Remover filtros sem endpoint/relação de `apps/backend/src/evento/evento.config.ts` e testar a configuração ativa em `apps/backend/src/evento/dto/evento.dto.spec.ts`.

### Fase 2 — Completar capacidades genéricas que a rota requer

**Requisitos:** REQ-003, REQ-005

**2.1 — Suportar data e hora nos formulários dinâmicos**

Estender o contrato de metadados (`packages/utils/src/contracts/crud-meta.ts`) e o renderer (`generic-crud-form.component.ts/.html`) com tipo de data/hora apropriado. Converter valor de entrada/saída preservando a hora e formato ISO esperado pela API. A melhoria deve ser genérica para qualquer recurso com timestamps; incluir testes para inicializar, editar e submeter sem perder horário.

- [x] T004 [Plan:2.1] Adicionar tipo de data/hora e preservar timestamp no controle genérico em `packages/utils/src/contracts/crud-meta.ts` e `apps/frontend/src/app/shared/components/crud/generic-crud-form.component.ts`; testar em `apps/frontend/src/app/shared/components/crud/generic-crud-form.component.spec.ts`.

**2.2 — Parametrizar rótulo e semântica da exclusão**

Estender `CrudPageConfig` e `GenericCrudPageComponent` para obter o nome exibido do registro (Eventos: `titulo`) e o texto de confirmação conforme `deleteMode`. O registro deve ser descrito como removido/arquivado da listagem quando o modo for soft; não afirmar que a ação é irreversível. Preservar comportamento de outros recursos e cobrir a configuração com testes de componente.

- [x] T005 [Plan:2.2] Parametrizar identificador de linha e confirmação de soft delete em `apps/frontend/src/app/shared/components/crud/generic-crud-page.component.ts` e validar em `apps/frontend/src/app/shared/components/crud/generic-crud-page.component.spec.ts`.

**2.3 — Tornar visível o estado de opções dinâmicas**

Em `SmartFilterBarComponent` e no formulário genérico, representar carregamento e falha de `optionsEndpoint` sem descartar o erro silenciosamente nem apresentar uma lista vazia como se o recurso não tivesse opções. A UI deve permitir identificar a dependência indisponível e tentar novamente; nenhuma opção fictícia deve ser enviada.

- [x] T006 [Plan:2.3] Exibir erro e retry para `optionsEndpoint` em `apps/frontend/src/app/shared/components/crud/smart-filter-bar.component.ts` e `apps/frontend/src/app/shared/components/crud/generic-crud-form.component.ts`; testar nos dois arquivos `.spec.ts` correspondentes em `apps/frontend/src/app/shared/components/crud/`.

### Fase 3 — Construir a rota com os componentes compartilhados

**Requisitos:** REQ-001, REQ-002, REQ-003, REQ-004, REQ-005, REQ-006

**3.1 — Criar tipo e serviço CRUD de Eventos**

Criar contratos tipados `EventoDto`, `EventoCriacaoDto` e `EventoAtualizacaoDto` em `packages/utils/src/contracts/entities.ts` (e exportá-los pelo barrel, se necessário), alinhados à entidade/DTO existentes; datas trafegam como strings ISO e a atualização inclui `version`. Criar `apps/frontend/src/app/pages/eventos/eventos.service.ts` estendendo `GenericCrudService<EventoDto, EventoCriacaoDto, EventoAtualizacaoDto>` com `super('eventos')`. Não duplicar verbos HTTP nem definir URLs por operação na página.

- [x] T007 [Plan:3.1] Definir contratos `EventoDto`/`EventoCriacaoDto`/`EventoAtualizacaoDto` e serviço CRUD genérico em `packages/utils/src/contracts/entities.ts` e `apps/frontend/src/app/pages/eventos/eventos.service.ts`. O serviço usa o contrato de resposta (`EventoDto`); a página genérica aceita payloads `Record<string, unknown>` derivados dos metadados.

**3.2 — Criar a página de cadastro**

Criar `apps/frontend/src/app/pages/eventos/eventos-page.component.ts` usando `GenericCrudPageComponent`. Declarar colunas de título, descrição, datas, status e ações; configurar ordenação apenas nos campos aceitos pela API. Formulários e filtros vêm de `/eventos/meta`; os filtros rápidos de título/descrição usam `like`. O componente da página não deve conter listas ou regras locais para organizador/categoria.

- [x] T008 [Plan:3.2] Criar a página standalone e configuração de colunas baseada nos componentes CRUD em `apps/frontend/src/app/pages/eventos/eventos-page.component.ts`, `.html` e `.scss`.

**3.3 — Registrar rota e navegação protegidas**

Adicionar `/eventos` em `apps/frontend/src/app/app.routes.ts` como componente lazy com `authGuard` e `roleGuard('eventos:read')`. Adicionar item ao menu em `core/components/sidebar/sidebar-menu.config.ts`, com role e ícone existentes. Verificar no catálogo de permissões que `eventos:read/create/update/delete` são reconhecidos e não conceder permissões novas implicitamente.

- [x] T009 [Plan:3.3] Registrar rota lazy protegida e item de menu em `apps/frontend/src/app/app.routes.ts` e `apps/frontend/src/app/core/components/sidebar/sidebar-menu.config.ts`.

**3.4 — Conectar fluxo de busca e operações**

Usar a lista paginada remota da `CrudTableDataSource`, mantendo filtros na query e voltando à página 1 quando mudarem. Criação usa `POST`; edição carrega o registro atual com `GET /eventos/:id` antes de enviar `PATCH` com `version`; exclusão envia `DELETE /eventos/:id?version=...`, informa sucesso e atualiza a tabela. Erros de validação/negócio continuam passando pelos interceptors e handlers compartilhados.

- [x] T010 [Plan:3.4] Configurar filtros remotos, submissão create/update e exclusão com `version` na página de Eventos em `apps/frontend/src/app/pages/eventos/eventos-page.component.ts`.

### Fase 4 — Testes e validação da integração

**Requisitos:** REQ-001–REQ-007

**4.1 — Testar serviço e metadados**

Adicionar `eventos.service.spec.ts` cobrindo listagem com paginação e dois filtros `like`, consulta por id, POST, PATCH com versão no payload e DELETE com query `version`. Verificar que o serviço não faz chamadas diretas a endpoints de organizador/categoria.

- [x] T011 [Plan:4.1] Cobrir chamadas HTTP e serialização do serviço em `apps/frontend/src/app/pages/eventos/eventos.service.spec.ts`.

**4.2 — Testar página e fluxo de usuário**

Adicionar testes da página/rota para: guarda por `eventos:read`; colunas e dados vazios; filtro e reset de paginação; create/update/delete usando o modal genérico; confirmação que exibe `titulo` e explica soft delete; sucesso com refresh; acesso e ações respeitando roles; mensagens de erro de rede/API.

- [x] T012 [Plan:4.2] Cobrir a rota protegida, item de menu, filtros renderizados e página em `apps/frontend/src/app/pages/eventos/eventos-page.component.spec.ts`; a suíte existente da sidebar também passou.

**4.3 — Testar as extensões genéricas e executar gates**

Adicionar testes focados nos novos metadados de data/hora, texto de exclusão por modo e estado de erro/retry das opções dinâmicas. Validar também que os componentes genéricos atuais (smart filter, formulário, tabela/paginador) não perderam o comportamento dos recursos existentes.

- [ ] T013 [Plan:4.3] Gates de testes, typecheck e build passaram; a verificação runtime exigida para os endpoints permanece bloqueada pela indisponibilidade do PostgreSQL local em `127.0.0.1:5433`.

Executar:

- `pnpm --filter frontend test`
- `pnpm --filter frontend typecheck`
- `pnpm --filter frontend build`
- Testes direcionados dos arquivos de Eventos no backend caso os itens 1.1–1.3 sejam alterados.

## Estrutura alvo

```text
packages/utils/src/contracts/entities.ts
apps/backend/src/evento/
  dto/create-evento.dto.ts
  evento.config.ts
  infrastructure/adapters/evento-crud-lista-leitura.adapter.ts
  infrastructure/typeorm-evento-repositorio.adapter.ts
apps/frontend/src/app/
  app.routes.ts
  core/components/sidebar/sidebar-menu.config.ts
  pages/eventos/
    eventos-page.component.ts
    eventos-page.component.html
    eventos-page.component.scss
    eventos-page.component.spec.ts
    eventos.service.ts
    eventos.service.spec.ts
  shared/components/crud/
    generic-crud-page.component.ts
    generic-crud-page.component.spec.ts
    generic-crud-form.component.ts
    generic-crud-form.component.spec.ts
    smart-filter-bar.component.ts
    smart-filter-bar.component.spec.ts
```

## Critérios de aceite

1. Usuário sem `eventos:read` não consegue abrir `/eventos`; usuários autorizados veem a página pelo menu.
2. A tela usa uma única abstração genérica para todas as operações CRUD e consome os schemas/filtros enviados pelo backend.
3. Título e descrição filtram por correspondência parcial, sem diferenciar caixa; filtros simultâneos são combinados conforme o contrato AND da API.
4. Organizador/categoria só aparecem quando o backend publicar opções e filtro realmente funcionais; habilitá-los exige mudar os metadados/contratos, não criar componentes específicos.
5. Criar e editar preservam datas/horários; edição envia a versão atual e conflitos/erros são apresentados pelo fluxo compartilhado.
6. Excluir chama soft delete com `version`, comunica corretamente a ação e a lista não retorna o registro excluído.
7. Testes, typecheck e build do frontend passam; testes de backend da leitura passam se o contrato de filtro for alterado.

## Requirement Mapping

| REQ ID | Descrição | Plan Items | Evidência de implementação |
|---|---|---|---|
| REQ-001 | Rota e menu protegidos por permissão | 3.3, 4.2 | `app.routes.ts`, `sidebar-menu.config.ts`, testes da página/rota |
| REQ-002 | Listagem paginada e busca livre em título/descrição | 1.2, 3.2, 3.4, 4.1, 4.2 | `evento-crud-lista-leitura.adapter.ts`, página e specs do serviço/filtro |
| REQ-003 | Metadados dinâmicos e acoplamento futuro de campos/opções | 1.1, 1.3, 2.1, 2.3, 3.1, 3.2, 4.3 | DTO/metadados, `crud-meta.ts`, formulário/filtro genéricos e `EventoDto` |
| REQ-004 | Criar, buscar, editar e excluir via endpoints genéricos | 3.1, 3.2, 3.4, 4.1, 4.2 | `eventos.service.ts`, página e testes HTTP |
| REQ-005 | Soft delete com UX e listagem coerentes | 1.2, 2.2, 3.4, 4.2 | listagem/DTO, `GenericCrudPageComponent`, testes do delete |
| REQ-006 | Organizador/categoria só quando houver API e relação | 1.3, 2.3, 3.2, 4.1 | `evento.config.ts`, SmartFilterBar e testes sem endpoints simulados |
| REQ-007 | Cobertura de integração, erros, estados e permissões | 4.1, 4.2, 4.3 | specs frontend e testes direcionados backend |

## Resultado da execução

- A leitura de Eventos agora aplica `like` case-insensitive, paginação, ordenação e contagem no banco, excluindo os registros soft-deleted.
- `organizadorId` e categoria permanecem fora dos metadados executáveis até existirem endpoints/opções e relações correspondentes; a tela consome extensões futuras por metadata.
- Validação automatizada: 247 testes frontend passaram na suíte completa e 10 testes do módulo Evento passaram; typecheck e builds dos apps passaram. O build frontend reporta warnings de orçamento/CommonJS.
- A execução do teste e2e padrão do backend foi tentada, mas não concluiu porque o PostgreSQL esperado em `127.0.0.1:5433` não está disponível. O teste falhou por timeout de conexão, sem alcançar as asserções da aplicação. Os endpoints precisam de nova verificação runtime quando o banco estiver disponível.

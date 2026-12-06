---
feature: painel-indicadores
especificacao: specs/painel-indicadores.md
decisoes: docs/cu03-decisoes.md
status: implementado em 06/12/2026
progresso: "[ ] pendente · [/] em andamento · [x] concluído"
---

# Painel de Indicadores · Plano técnico

Especificação de negócio: [`specs/painel-indicadores.md`](../painel-indicadores.md). Decisões: [`docs/cu03-decisoes.md`](../../docs/cu03-decisoes.md). Este plano substitui o rascunho anterior, que usava caminhos e assinaturas que não existem no repositório.

## 0. Decisões de implementação

- **D-1 Autorização no caso de uso.** As rotas do painel usam `JwtAuthGuard` apenas para autenticar. A permissão é verificada no caso de uso, que registra `DENIED` antes de lançar `BusinessException`. O guard padrão `@Operation` não é usado nessas rotas porque ele nega antes de o log ser gravado. As roles são registradas no `RolesCatalog` na inicialização do módulo.
- **D-2 Porta de leitura.** `DashboardDataPort.loadSnapshot` devolve fatos mínimos de uma única leitura consistente. O domínio é puro e testável.
- **D-3 Fonte temporária.** O repositório não tem Evento, Ingresso e Público. A composition root usa `DemoDashboardDataAdapter`, determinístico, até os módulos existirem (ADR-012).
- **D-4 Minimização de dados.** A porta nunca devolve nome, CPF, e-mail, telefone ou data de nascimento. A idade é calculada no adapter.
- **D-5 Relatório atrás de porta.** `ReportGeneratorPort` com adapter determinístico. Sem provedor externo na v1.
- **D-6 Contratos aditivos.** Só adicionar enums, DTOs e chaves em `ERROR_CODES`. Nenhum contrato existente muda.
- **D-7 Camada de aplicação sem decorators.** Casos de uso são classes simples, instanciadas por `useFactory` no módulo Nest.
- **D-8 Nomes.** Código, roles e erros em inglês; interface em português. Entidades e tabelas novas do painel em inglês para não colidir com os módulos futuros.

## 0. Status em 06/12/2026

- Backend do CU03 implementado e coberto por testes de domínio, aplicação, controller, módulo, adapters e migrações.
- Frontend do CU03 implementado com as telas 01 a 06, store de signals, filtros, comparação, relatório, configurações e testes de componentes.
- Gates executados no backend: 511 testes passando, typecheck, lint e build.
- Gates executados no frontend: 169 testes passando, typecheck e build.
- Lighthouse no painel: acessibilidade 1,0, boas práticas 1,0 e SEO 1,0, sem falhas.
- Validação manual no navegador feita com Administrador: painel, perfil, acessibilidade, retenção, detalhe, filtros, comparação, relatório e configurações.
- Correções da auditoria de 06/12/2026 aplicadas: redirect da raiz com espera de roles, guarda `dashboard:read`, consistência dos eventos elegíveis (139/161 e 14/15), lista de ocupação recente com “ver todos”, contraste dos badges, nomes acessíveis, diálogo de configurações com foco/trap/Escape, um único `main`, `tabpanel`, toggle de gráfico só na ocupação, relatório sem evento parcial, ações de erro específicas, sugestões de bairro/CEP, legenda de supressão, carga sob demanda das rotas e tipografia de leitura.
- Pendências conhecidas: teste manual com Funcionário, e2e autenticado completo, e2e do relatório em produção, decisão de identidade visual (SECULT lidera ou co-brand UEG; pesquisa em `docs/paleta-e-identidade.md`) e exportação em PDF fora da v1.

## 1. Estrutura real

```text
packages/utils/src/dashboard/
  constants.ts
  dto.ts
  index.ts

apps/backend/src/dashboard/
  domain/
    date-range.ts
    occupancy.ts
    age-band.ts
    retention.ts
    small-group-protection.ts
    facts.ts
    overview-builder.ts
    indicators.ts
    report.ts
  application/
    ports/
      dashboard-data.port.ts
      dashboard-settings.port.ts
      access-log.port.ts
      clock.port.ts
      report-generator.port.ts
    audit.ts
    use-cases/
      get-dashboard-overview.use-case.ts
      get-profile.use-case.ts
      get-accessibility.use-case.ts
      get-retention.use-case.ts
      get-dashboard-settings.use-case.ts
      get-dashboard-filters.use-case.ts
      list-events.use-case.ts
      get-event-detail.use-case.ts
      compare.use-case.ts
      generate-report.use-case.ts
      update-dashboard-settings.use-case.ts
  infrastructure/
    adapters/
      demo-dashboard-data.adapter.ts
      typeorm-dashboard-settings.adapter.ts
      typeorm-access-log.adapter.ts
      system-clock.adapter.ts
      template-report-generator.adapter.ts
    entities/
      dashboard-settings.entity.ts
      dashboard-access-log.entity.ts
    http/
      dashboard.controller.ts
      dto/
    testing/
      fakes.ts
  dashboard.module.ts
  dashboard.roles.ts

apps/frontend/src/app/pages/painel-indicadores/
  dashboard-api.service.ts
  dashboard-store.service.ts
  dashboard-labels.ts
  components/
    dashboard-filter-form/
    distribution-bars/
    error-state/
    kpi-card/
    occupancy-bars/
    period-filter/
    protected-value/
    trend-chart/
    view-tabs/
  pages/
    overview/dashboard-overview-page.component.ts
    event-detail/dashboard-event-detail-page.component.ts
    filters/dashboard-filters-page.component.ts
    report/dashboard-report-page.component.ts
  styles/dashboard-tokens.css
```

## 2. Fase 1 · Contratos (`packages/utils`)

- [x] `constants.ts` com `PERIOD_PRESETS`, `DEFAULT_PERIOD_PRESET` (configurável), `AGE_BANDS`, `DISABILITY_TYPES`, `RETENTION_UNITS`, `COMPARISON_KINDS`, `DASHBOARD_PERMISSIONS`, `DASHBOARD_ROLES`, `MIN_GROUP_SIZE`, `COMPARISON_MIN_ITEMS`, `COMPARISON_MAX_ITEMS`, `MAX_RETENTION_DAYS`
- [x] `dto.ts` com `DashboardFilter`, `ProtectedCount`, `EventOccupancy`, `TrendPoint`, `DashboardOverview`, `AgeDistribution`, `LocationDistribution`, `AccessibilityIndicator`, `RetentionIndicator`, `EventDetail`, `ComparisonResult`, `AnalyticalReport`, `RetentionSettingsDto`
- [x] Chaves `DASHBOARD_*` em `ERROR_CODES`, somente aditivas
- [x] `export * from './dashboard'` em `packages/utils/src/index.ts`
- [x] `pnpm --filter @repo/utils typecheck` e `build`

## 3. Fase 2 · Domínio (TDD)

Testes antes do código, um `it` por regra:

- [x] `date-range.spec.ts`: presets, clamp de fim de mês, `CUSTOM` incompleto, `start > end`, deslocamento de ano com 29/02
- [x] `occupancy.spec.ts`: 126/388 = 32,5; capacidade líquida; capacidade zero; válidos acima da capacidade; média ponderada; arredondamento
- [x] `age-band.spec.ts`: bordas 12/13, 17/18, 29/30, 44/45, 59/60; idade negativa; empate na faixa mais jovem; sem contagem
- [x] `small-group-protection.spec.ts`: 0, 1 a 4, 5; supressão complementar; duas células suprimidas; nenhuma visível
- [x] `retention.spec.ts`: retorno dentro da janela; fora da janela; mesmo evento; base vazia; janela em meses com clamp
- [x] `overview-builder.spec.ts`: evento futuro parcial fora da média; sem evento elegível; filtro de faixa recorta a população; sem CEP vira `NOT_INFORMED`; dois tipos de deficiência; retenção
- [x] `indicators.spec.ts`: perfil, acessibilidade, localização, detalhe e comparação
- [x] `report.spec.ts`: relatório determinístico, período, categoria/evento exclusivos, aviso de revisão, dados protegidos

## 4. Fase 3 · Aplicação

- [x] Portas e tokens
- [x] `audit.ts` com `authorize` e `withAudit`, log não bloqueante
- [x] Casos de uso com testes usando fakes em memória
- [x] `get-dashboard-overview`: nega Funcionário e grava `DENIED`; 32,5%; log `VIEW`; `REFRESH`; falha 503; `CUSTOM` inválido; ano anterior
- [x] `update-dashboard-settings`: atualiza e incrementa versão; conflito 409; valor inválido; permissão
- [x] `compare`: 1, 6, repetidos e tipos misturados; período com ano anterior; itens protegidos
- [x] `generate-report`: período obrigatório; sem dados; falha; texto protegido; permissão
- [x] `list-events`, `get-event-detail`, `get-profile`, `get-accessibility`, `get-retention`: vazio, ordenação, 404, permissão e log

## 5. Fase 4 · Infraestrutura

- [x] Migração `dashboard_settings` (linha única, `defaultPeriodPreset`, janela de retenção, `version`)
- [x] Migração `dashboard_access_log` (append-only, índices por `occurredAt` e `userId`)
- [x] `DemoDashboardDataAdapter` com dados determinísticos de 6 meses, 14 eventos, evento futuro e grupos pequenos
- [x] `TypeOrmDashboardSettingsAdapter` com concorrência otimista
- [x] `TypeOrmAccessLogAdapter` somente insert
- [x] `SystemClockAdapter` com America/Sao_Paulo
- [x] `TemplateReportGeneratorAdapter` determinístico
- [x] Testes de integração de settings e log; teste do adapter de demonstração

## 6. Fase 5 · HTTP

| Método e rota | Permissão | Caso de uso |
| --- | --- | --- |
| `GET /dashboard/overview` | `dashboard:read` | `GetDashboardOverviewUseCase` |
| `GET /dashboard/profile` | `dashboard:read` | `GetProfileUseCase` |
| `GET /dashboard/accessibility` | `dashboard:read` | `GetAccessibilityUseCase` |
| `GET /dashboard/retention` | `dashboard:read` | `GetRetentionUseCase` |
| `GET /dashboard/events` | `dashboard:read` | `ListEventsUseCase` |
| `GET /dashboard/events/:eventId` | `dashboard:read` | `GetEventDetailUseCase` |
| `POST /dashboard/comparisons` | `dashboard:read` | `CompareUseCase` |
| `POST /dashboard/reports` | `dashboard:report` | `GenerateReportUseCase` |
| `GET /dashboard/settings` | `dashboard:read` | leitura da porta |
| `PUT /dashboard/settings` | `dashboard:settings` | `UpdateDashboardSettingsUseCase` |

- [x] DTOs com `class-validator`
- [x] Controller fino, autenticação por `JwtAuthGuard`, autorização no caso de uso
- [x] Mapeamento de `ERROR_CODES` para HTTP
- [ ] e2e autenticado completo: 403 do Funcionário com log; 401 sem token; período inválido; comparação inválida; conflito 409; resposta sem dados pessoais (casos de uso e controller cobertos; falta subir o AppModule com autenticação real)
- [x] Módulo Nest como composition root
- [x] Roles registradas no `RolesCatalog`

## 7. Fase 6 · Frontend

- [x] Tokens do painel
- [x] Store com signals, estados `idle`, `loading`, `success`, `error`, `insufficient`
- [x] Verificação de `dashboard:read` na página e no item de menu
- [x] Item de menu visível só para `dashboard:read`
- [x] Tela 01 Painel
- [x] Tela 02 Perfil, acessibilidade e retenção, com janela configurável
- [x] Tela 03 Detalhe do evento
- [x] Tela 04 Filtrar e comparar
- [x] Tela 05 Gerar relatório
- [x] Tela 06 Exceções e estados
- [x] Tabela alternativa em todo gráfico
- [x] Navegação por teclado, foco visível e contraste
- [x] Testes de componentes com Vitest e TestBed

## 8. Gates

- [x] `pnpm typecheck`
- [x] `pnpm lint`
- [x] `pnpm test`
- [x] `pnpm build`
- [ ] Teste manual no navegador com Funcionário (Administrador validado)
- [x] Nenhum `any`
- [x] Nenhum `confirm()`, `alert()` ou `prompt()`
- [x] Nenhuma cor hexadecimal fora dos tokens
- [x] Nenhuma resposta com nome, CPF, e-mail ou telefone de pessoa

## 9. Riscos e mitigação

| Risco | Mitigação |
| --- | --- |
| Dados de demonstração virarem produção | ADR-012, adapter separado, aviso na UI de demonstração e teste que impede uso fora de `NODE_ENV=development` ou flag explícita |
| Cálculo pesado em memória | Snapshot mínimo, agregação no domínio, teste de volume e meta de 5 segundos |
| Divergência com Evento/Ingresso futuros | Porta estável, fakes e contrato documentado |
| LGPD em grupos pequenos | RN-17 e testes com 1 a 4 pessoas em todas as visões |
| Relatório com texto inadequado | Texto determinístico, aviso de revisão humana e nenhum dado pessoal |

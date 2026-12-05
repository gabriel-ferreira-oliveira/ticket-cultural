---
feature: painel-indicadores
especificacao: specs/painel-indicadores.md
decisoes: docs/cu03-decisoes.md
status: aprovado para implementação em 05/12/2026, sem pendências abertas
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
      retention-settings.port.ts
      access-log.port.ts
      clock.port.ts
      report-generator.port.ts
    audit.ts
    use-cases/
      get-dashboard-overview.use-case.ts
      get-profile.use-case.ts
      get-accessibility.use-case.ts
      get-retention.use-case.ts
      list-events.use-case.ts
      get-event-detail.use-case.ts
      compare.use-case.ts
      generate-report.use-case.ts
      update-retention-window.use-case.ts
  infrastructure/
    adapters/
      demo-dashboard-data.adapter.ts
      typeorm-retention-settings.adapter.ts
      typeorm-access-log.adapter.ts
      system-clock.adapter.ts
      template-report-generator.adapter.ts
    entities/
      retention-settings.entity.ts
      dashboard-access-log.entity.ts
    http/
      dashboard.controller.ts
      dto/
    testing/
      fakes.ts
  dashboard.module.ts
  dashboard.roles.ts

apps/frontend/src/app/pages/dashboard/
  dashboard-page.component.ts
  dashboard.routes.ts
  dashboard.store.ts
  dashboard.api.ts
  components/
    kpi-card.component.ts
    period-filter.component.ts
    view-tabs.component.ts
    occupancy-bars.component.ts
    trend-chart.component.ts
    distribution-bars.component.ts
    protected-value.component.ts
    data-table-alt.component.ts
    inline-alert.component.ts
    access-denied-state.component.ts
  pages/
    overview.page.ts
    profile.page.ts
    accessibility.page.ts
    retention.page.ts
    event-detail.page.ts
    events.page.ts
    report.page.ts
```

## 2. Fase 1 · Contratos (`packages/utils`)

- [ ] `constants.ts` com `PERIOD_PRESETS`, `DEFAULT_PERIOD_PRESET` (configurável), `AGE_BANDS`, `DISABILITY_TYPES`, `RETENTION_UNITS`, `COMPARISON_KINDS`, `DASHBOARD_PERMISSIONS`, `DASHBOARD_ROLES`, `MIN_GROUP_SIZE`, `COMPARISON_MIN_ITEMS`, `COMPARISON_MAX_ITEMS`, `MAX_RETENTION_DAYS`
- [ ] `dto.ts` com `DashboardFilter`, `ProtectedCount`, `EventOccupancy`, `TrendPoint`, `DashboardOverview`, `AgeDistribution`, `LocationDistribution`, `AccessibilityIndicator`, `RetentionIndicator`, `EventDetail`, `ComparisonResult`, `AnalyticalReport`, `RetentionSettingsDto`
- [ ] Chaves `DASHBOARD_*` em `ERROR_CODES`, somente aditivas
- [ ] `export * from './dashboard'` em `packages/utils/src/index.ts`
- [ ] `pnpm --filter @repo/utils typecheck` e `build`

## 3. Fase 2 · Domínio (TDD)

Testes antes do código, um `it` por regra:

- [ ] `date-range.spec.ts`: presets, clamp de fim de mês, `CUSTOM` incompleto, `start > end`, deslocamento de ano com 29/02
- [ ] `occupancy.spec.ts`: 126/388 = 32,5; capacidade líquida; capacidade zero; válidos acima da capacidade; média ponderada; arredondamento
- [ ] `age-band.spec.ts`: bordas 12/13, 17/18, 29/30, 44/45, 59/60; idade negativa; empate na faixa mais jovem; sem contagem
- [ ] `small-group-protection.spec.ts`: 0, 1 a 4, 5; supressão complementar; duas células suprimidas; nenhuma visível
- [ ] `retention.spec.ts`: retorno dentro da janela; fora da janela; mesmo evento; base vazia; janela em meses com clamp
- [ ] `overview-builder.spec.ts`: evento futuro parcial fora da média; sem evento elegível; filtro de faixa recorta a população; sem CEP vira `NOT_INFORMED`; dois tipos de deficiência; retenção
- [ ] `indicators.spec.ts`: perfil, acessibilidade, localização, detalhe e comparação
- [ ] `report.spec.ts`: relatório determinístico, período, categoria/evento exclusivos, aviso de revisão, dados protegidos

## 4. Fase 3 · Aplicação

- [ ] Portas e tokens
- [ ] `audit.ts` com `authorize` e `withAudit`, log não bloqueante
- [ ] Casos de uso com testes usando fakes em memória
- [ ] `get-dashboard-overview`: nega Funcionário e grava `DENIED`; 32,5%; log `VIEW`; `REFRESH`; falha 503; `CUSTOM` inválido; ano anterior
- [ ] `update-retention-window`: atualiza e incrementa versão; conflito 409; valor inválido; permissão
- [ ] `compare`: 1, 6, repetidos e tipos misturados; período com ano anterior; itens protegidos
- [ ] `generate-report`: período obrigatório; sem dados; falha; texto protegido; permissão
- [ ] `list-events`, `get-event-detail`, `get-profile`, `get-accessibility`, `get-retention`: vazio, ordenação, 404, permissão e log

## 5. Fase 4 · Infraestrutura

- [ ] Migração `dashboard_settings` (linha única, `defaultPeriodPreset`, janela de retenção, `version`)
- [ ] Migração `dashboard_access_log` (append-only, índices por `occurredAt` e `userId`)
- [ ] `DemoDashboardDataAdapter` com dados determinísticos de 6 meses, 14 eventos, 1.842 ingressos válidos, 148 PcD e 38,4% de retenção, incluindo eventos futuros e grupos pequenos
- [ ] `TypeOrmDashboardSettingsAdapter` com concorrência otimista
- [ ] `TypeOrmAccessLogAdapter` somente insert
- [ ] `SystemClockAdapter` com America/Sao_Paulo
- [ ] `TemplateReportGeneratorAdapter` determinístico
- [ ] Testes de integração de settings e log; teste do adapter de demonstração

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

- [ ] DTOs com `class-validator`
- [ ] Controller fino, autenticação por `JwtAuthGuard`, autorização no caso de uso
- [ ] Mapeamento de `ERROR_CODES` para HTTP
- [ ] e2e: 403 do Funcionário com log; 401 sem token; período inválido; comparação inválida; conflito 409; resposta sem dados pessoais
- [ ] Módulo Nest como composition root
- [ ] Roles registradas no `RolesCatalog`

## 7. Fase 6 · Frontend

- [ ] Tokens do painel
- [ ] Store com signals, estados `idle`, `loading`, `success`, `error`, `insufficient`
- [ ] Guard de rota com `dashboard:read`
- [ ] Item de menu visível só para `dashboard:read`
- [ ] Tela 01 Painel
- [ ] Tela 02 Perfil, acessibilidade e retenção, com janela configurável
- [ ] Tela 03 Detalhe do evento
- [ ] Tela 04 Filtrar e comparar
- [ ] Tela 05 Gerar relatório
- [ ] Tela 06 Exceções e estados
- [ ] Tabela alternativa em todo gráfico
- [ ] Navegação por teclado, foco visível e contraste
- [ ] Testes de componentes com Vitest e TestBed

## 8. Gates

- [ ] `pnpm typecheck`
- [ ] `pnpm lint`
- [ ] `pnpm test`
- [ ] `pnpm build`
- [ ] Teste manual no navegador com Administrador e Funcionário
- [ ] Nenhum `any`
- [ ] Nenhum `confirm()`, `alert()` ou `prompt()`
- [ ] Nenhuma cor hexadecimal fora dos tokens
- [ ] Nenhuma resposta com nome, CPF, e-mail ou telefone de pessoa

## 9. Riscos e mitigação

| Risco | Mitigação |
| --- | --- |
| Dados de demonstração virarem produção | ADR-012, adapter separado, aviso na UI de demonstração e teste que impede uso fora de `NODE_ENV=development` ou flag explícita |
| Cálculo pesado em memória | Snapshot mínimo, agregação no domínio, teste de volume e meta de 5 segundos |
| Divergência com Evento/Ingresso futuros | Porta estável, fakes e contrato documentado |
| LGPD em grupos pequenos | RN-17 e testes com 1 a 4 pessoas em todas as visões |
| Relatório com texto inadequado | Texto determinístico, aviso de revisão humana e nenhum dado pessoal |

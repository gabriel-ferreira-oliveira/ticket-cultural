---
feature: painel-indicadores
tipo: plano de implementação das telas (frontend)
especificacao: specs/painel-indicadores.md
plano-tecnico: specs/plan/painel-indicadores-plan.md (Fase 6 aponta para este documento)
prototipos: prototipos/*.dc.html · imagens em prototipos/previews/
status: implementado na aplicação em 06/12/2026; HTML do protótipo preservado como referência
progresso: "[ ] pendente · [/] em andamento · [x] concluído"
---

# Painel de Indicadores · Plano de implementação dos protótipos

Este plano detalha **como transformar cada tela do protótipo em componentes**: o que cada elemento exibe (de qual campo do DTO), quais estados existem, o que dispara requisição, o que é acessibilidade obrigatória e quais testes escrever antes. Ele complementa a Fase 6 do plano técnico e não substitui a Fase 0 (aprovação e questões em aberto).

**Legenda.** **[ASSUMIDO]** = convenção do repo não verificada (Angular com componentes standalone e signals, nomes de pastas). Os protótipos são referência visual e de comportamento. Em conflito entre protótipo e spec, vale a spec.

## 0. Como usar os protótipos

- `prototipos/Main.dc.html` (01), `Visoes` (02), `Detalhe` (03), `Filtros` (04), `Relatorio` (05) e `Excecoes` (06) abrem direto no navegador. `previews/*.png` mostra cada tela em 1280 px.
- `canvas.json` guarda a posição das telas no canvas de design (não é usado na implementação).
- Os números são exemplos ilustrativos. Não copiar para fixtures como se fossem regra.

## 1. Ajustes a fazer nos protótipos antes de implementar

As decisões de negócio estão fechadas em `docs/cu03-decisoes.md`. O protótipo continua sendo referência visual; os ajustes abaixo entram na implementação real e podem ser aplicados ao HTML depois, se ele for usado em apresentação.

- [ ] 01: recalcular o KPI "Ocupação média" como média **ponderada** (RN-07). O 61,3% atual é média simples.
- [ ] 01 e 04: marcar evento futuro com selo "parcial" e excluí-lo da média e da tendência (RN-04). Hoje o Concerto de câmara (16/12) aparece como evento comum.
- [ ] 02, 03 e 04: exibir contagem suprimida como "menos de 5" (RN-17) em ao menos um exemplo por tela.
- [ ] 02: incluir o campo "Janela de retenção" com botão Alterar e o modal do UC-04 (valor, unidade, aviso de conflito de versão).
- [ ] 02: mostrar uma visão por vez com abas (hoje as 3 visões aparecem lado a lado só para revisão).
- [ ] 01: estado do botão "Comparar com o ano anterior" desabilitado com dica quando não houver dados (D-30).
- [ ] 06: incluir "Janela inválida" e "Conflito de versão" (RN-15) e a variante de sessão expirada com "Ir para o login".
- [ ] 01: mostrar carregamento com `aria-busy` e manter o painel anterior em falha de atualização.
- [ ] 04: limitar a seleção a 5 itens e impedir repetição e mistura de tipos.
- [ ] 05: mostrar progresso, permitir cancelar durante a geração e limitar a 30 segundos.
- [/] Identidade visual: pesquisa concluída em `docs/paleta-e-identidade.md` — UEG `#1D2362`, SECULT `#117871`; a decisão do acento único está pendente antes de trocar os tokens.

## 2. Design tokens (um único arquivo de tema)

Valores do protótipo, a trocar pelos oficiais da UEG (Q18). Todos os pares de texto abaixo foram escolhidos para contraste mínimo de 4,5:1.

```css
/* apps/web/src/styles/dashboard-tokens.css  [ASSUMIDO: caminho] */
:root {
  --dash-navy:        #0B2F6B; /* cabeçalho, botão primário, aba ativa */
  --dash-blue:        #2563C9; /* barras e linhas */
  --dash-green:       #1E7A3C; /* acessibilidade */
  --dash-bg:          #EEF2F8; /* fundo da página */
  --dash-surface:     #FFFFFF;
  --dash-border:      #DCE3EF;
  --dash-text:        #525252;
  --dash-text-strong: #171717;
  --dash-text-muted:  #5E6877;
  --dash-on-navy-muted: #C9D6F2;
  --dash-track:       #E6E9EF;
  --dash-error-bg: #FFF1F1; --dash-error-border: #F3C5C5; --dash-error-text: #8A1C1C;
  --dash-warn-bg:  #FFF8E1; --dash-warn-border:  #F0DCA0; --dash-warn-text:  #6B4400;
  --dash-info-bg:  #EEF2FF; --dash-info-border:  #C9D3F5; --dash-info-text:  #2A3F9E;
  --dash-radius-card: 16px; --dash-radius-control: 8px;
  --dash-font: Inter, 'Segoe UI', system-ui, sans-serif; --dash-font-size: 12px;
}
```

- [ ] Arquivo de tokens criado e importado só pela feature (sem sobrescrever o tema global)
- [ ] Teste visual ou de contraste automatizado para os pares texto/fundo da lista acima
- [ ] Nenhuma cor hexadecimal fora deste arquivo

## 3. Inventário de componentes **[ASSUMIDO: nomes e pasta]**

| Componente | Usado em | Entradas principais |
| --- | --- | --- |
| `PageHeaderComponent` | 01 a 06 | `title`, `subtitle`, `updatedAt?`, ações projetadas |
| `KpiCardComponent` | 01, 03 | `value`, `label`, `caption`, `progress?` |
| `PeriodSegmentedComponent` | 01, 04 | `preset`, evento `presetChange` |
| `ViewTabsComponent` | 01, 02, 04 | `tabs`, `active` (padrão ARIA tablist) |
| `OccupancyBarListComponent` | 01, 04 | `EventOccupancy[]`, evento `eventSelected` |
| `TrendChartComponent` | 01 | `TrendPoint[]`, `previousYear?`, `kind: 'bars'\|'lines'` |
| `DistributionBarsComponent` | 02, 03 | `items: {label, count: ProtectedCount}[]` |
| `ProtectedValueComponent` | 02, 03, 04, 05 | `ProtectedCount` (mostra "menos de 5" quando suprimido) |
| `DataTableAltComponent` | todo gráfico | dados do gráfico em tabela (alternativa acessível) |
| `InlineAlertComponent` | 01 a 06 | `variant: 'error'\|'warn'\|'info'`, `code?` |
| `ErrorStateComponent` | 01 a 06 | `code` (mapeia para título, mensagem e ação) |
| `ConfirmDialogComponent` / `DiscardDialogComponent` | 02, 05 | `open`, saídas; sempre `<dialog>`, nunca `confirm()` |

## 4. Telas

### 4.1 Tela 01 · Painel (`OverviewPage`)

**Origem de dados:** `DashboardStore.overview()` (`GET /dashboard/overview`).

| Elemento do protótipo | Campo ou ação |
| --- | --- |
| "Atualizado em" | `overview.generatedAt`, formatado `dd/MM/yyyy · HH:mm` (pt-BR, fuso America/Sao_Paulo) |
| Botão Atualizar | `store.load('REFRESH')` |
| Botão Gerar relatório | navega para `relatorio` (visível só com `dashboard:report`) |
| KPI Ocupação média | `kpis.averageOccupancyRate` + `kpis.eventCount` |
| KPI Ingressos válidos | `kpis.validTickets` |
| KPI Retenção | `kpis.retentionRate` + janela vigente |
| KPI Pessoas com deficiência | `kpis.peopleWithDisability` (`ProtectedValueComponent`) |
| Botões de período | `filter.preset`; "Personalizado" abre o par de datas |
| Aplicar filtros / Limpar filtros | `store.filter.set(...)` + `load()`; Limpar volta a `SIX_MONTHS` |
| Barras por evento | `overview.events[]` ordenado por data desc; clique navega para `eventos/:eventId` |
| Linha de tendência | `overview.trend`; tracejado = `overview.previousYearTrend` |
| Caixa "Comparar com o ano anterior" | `store.comparePreviousYear` + `load()` |
| Barras/Linhas | `store.chartKind` (**sem** requisição, AC-10) |

**Estados**
- [ ] carregamento: esqueleto dos KPIs e dos gráficos, com `aria-busy="true"` na região
- [ ] `insufficientData`: some o gráfico e aparece "Não há dados suficientes para gerar os indicadores"
- [ ] erro bloqueante (`status = 'error'`): `ErrorStateComponent` com o código; sem indicador antigo na tela
- [ ] aviso não bloqueante (`notice`): `InlineAlertComponent` acima dos gráficos, painel anterior mantido

**Testes antes do código:** itens da seção 8 do plano técnico para o painel (AC-01, 02, 03, 10, 11, 17, 19).

### 4.2 Tela 02 · Perfil, acessibilidade e retenção (`ProfilePage`, `AccessibilityPage`, `RetentionPage`)

Três rotas com a mesma moldura e as abas da tela 01. O protótipo as mostra lado a lado só para revisão.

- [ ] Perfil: `DistributionBarsComponent` com `AgeDistribution.items`, destaque da `predominantAgeBand`, lista de bairro e CEP com `NOT_INFORMED` como "Não informado"
- [ ] Acessibilidade: número grande com `totalPeople`, barras por `byType` (verde), nota "a soma por tipo pode superar o total" (RN-13)
- [ ] Retenção: número grande `rate`, `baseSize` e `returned` protegidos, faixa mais frequente, bloco **Janela de retenção** com botão Alterar
- [ ] Modal de janela (UC-04): `FormBuilder` com valor (inteiro maior que zero) e unidade; envia `version`; em 409 mostra a versão atual e pede confirmação para tentar de novo
- [ ] Cada visão com `DataTableAltComponent` recolhível ("Ver dados em tabela")

### 4.3 Tela 03 · Detalhe do evento (`EventDetailPage`)

**Origem:** `GET /dashboard/events/:eventId`.

- [ ] Botão Voltar retorna à origem (painel ou lista filtrada) **mantendo filtros** (a store vive na rota pai)
- [ ] Quatro `KpiCardComponent`: capacidade (líquida, com legenda "390 lugares menos 2 bloqueados"), ocupados (válidos, com "emitidos e cancelados" na legenda), taxa com barra de progresso, faixa predominante
- [ ] Tabela por tipo de assento (Cadastrados, Ocupados, Bloqueados, Disponíveis) com total; nota "Bloqueados não entram como disponíveis"
- [ ] Cartões de perfil e acessibilidade do evento com `ProtectedValueComponent`
- [ ] Evento futuro: selo "parcial" e aviso de que ainda não entra nas médias
- [ ] 404 (evento inexistente): `ErrorStateComponent` com ação "Voltar ao painel"

### 4.4 Tela 04 · Filtrar e comparar (`EventsPage`)

- [ ] Painel de filtros com `FormBuilder`: categoria, faixa etária, período (preset e datas), localização, tipo de deficiência; Aplicar e Limpar
- [ ] Validação do par de datas no formulário; erro `DASHBOARD_INVALID_PERIOD` do servidor destaca o campo e **mantém os valores** (AC-17)
- [ ] Abas de comparação Eventos, Categorias, Períodos; trocar a aba limpa a seleção (`ComparisonForm.setOptions`)
- [ ] Tabela de eventos com checkbox por linha (`aria-label` com o nome do evento), ordenação por cabeçalho (`aria-sort`), paginação de 20
- [ ] Rodapé da lista com contagem de selecionados e botão Comparar habilitado só com 2 a 5 itens
- [ ] Resultado: barras de ocupação e quadro (faixa predominante, pessoas com deficiência) via `POST /dashboard/comparisons`
- [ ] Lista vazia: "Nenhum evento encontrado para os filtros informados" com ação Limpar filtros (não é erro)

### 4.5 Tela 05 · Gerar relatório (`ReportPage`)

- [ ] Modal de parâmetros (`<dialog>`): período obrigatório, categoria, evento, comparar períodos, preenchido com os filtros do painel (A4 do UC003.3)
- [ ] Erros de campo no próprio campo: "Informe o período do relatório" e "A data inicial não pode ser posterior à data final"
- [ ] Botão Gerar desabilitado durante a geração, com indicador de progresso e opção de cancelar (L12)
- [ ] Relatório: cabeçalho com período, eventos considerados, data, hora e autor; seções; conclusões
- [ ] Avisos fixos: "Apoio à decisão: revise o conteúdo..." e, enquanto a forma não for definida (RF003.07), o aviso de conteúdo ilustrativo
- [ ] Ações: Alterar parâmetros (reabre o modal com os valores usados) e Fechar
- [ ] Fechar o modal com dados digitados abre `DiscardDialogComponent`

### 4.6 Tela 06 · Exceções (`ErrorStateComponent`)

Uma única tabela de apresentação, usada em todas as telas:

```ts
// error-presentation.ts  [ASSUMIDO: ERROR_CODES importado de @repo/utils]
import { ERROR_CODES } from '@repo/utils';

export type ErrorVariant = 'error' | 'warn';
export interface ErrorPresentation {
  variant: ErrorVariant; title: string; message: string;
  action?: 'retry' | 'fix' | 'clearFilters' | 'login' | 'back' | 'editParams';
  blocking: boolean; // true: ocupa a tela; false: aviso acima do conteúdo
}

export const ERROR_PRESENTATION: Record<string, ErrorPresentation> = {
  [ERROR_CODES.DASHBOARD_ACCESS_DENIED]: { variant: 'error', title: 'Acesso negado', blocking: true, action: 'back',
    message: 'Você não possui permissão para acessar o painel de indicadores' },
  [ERROR_CODES.DASHBOARD_DATA_LOAD_FAILED]: { variant: 'error', title: 'Falha ao carregar', blocking: true, action: 'retry',
    message: 'Não foi possível carregar os indicadores. Tente novamente' },
  [ERROR_CODES.DASHBOARD_FILTER_FAILED]: { variant: 'error', title: 'Falha nos filtros', blocking: false, action: 'retry',
    message: 'Não foi possível aplicar os filtros. Tente novamente' },
  [ERROR_CODES.DASHBOARD_INVALID_PERIOD]: { variant: 'error', title: 'Período inválido', blocking: false, action: 'fix',
    message: 'A data inicial não pode ser posterior à data final' },
  [ERROR_CODES.DASHBOARD_NO_PRIOR_YEAR_DATA]: { variant: 'warn', title: 'Sem ano anterior', blocking: false,
    message: 'Não há dados do ano anterior para o mês selecionado' },
  [ERROR_CODES.DASHBOARD_COMPARISON_INVALID_SELECTION]: { variant: 'warn', title: 'Seleção insuficiente', blocking: false, action: 'fix',
    message: 'Selecione ao menos dois eventos, categorias ou períodos do mesmo tipo para comparar' },
  [ERROR_CODES.DASHBOARD_REPORT_PERIOD_REQUIRED]: { variant: 'error', title: 'Relatório: período', blocking: false, action: 'fix',
    message: 'Informe o período do relatório' },
  [ERROR_CODES.DASHBOARD_REPORT_INSUFFICIENT_DATA]: { variant: 'warn', title: 'Relatório: sem dados', blocking: false, action: 'editParams',
    message: 'Não há dados suficientes para gerar o relatório no período informado' },
  [ERROR_CODES.DASHBOARD_REPORT_FAILED]: { variant: 'error', title: 'Relatório: falha', blocking: false, action: 'retry',
    message: 'Não foi possível gerar o relatório. Tente novamente' },
  [ERROR_CODES.DASHBOARD_RETENTION_WINDOW_INVALID]: { variant: 'error', title: 'Janela inválida', blocking: false, action: 'fix',
    message: 'Informe um número inteiro maior que zero dentro do limite permitido' },
  [ERROR_CODES.DASHBOARD_SETTINGS_CONFLICT]: { variant: 'warn', title: 'Conflito de versão', blocking: false, action: 'fix',
    message: 'A configuração foi alterada por outro usuário. Confira o valor atual e tente novamente' },
  SESSION_EXPIRED: { variant: 'warn', title: 'Sessão expirada', blocking: true, action: 'login',
    message: 'Sua sessão expirou. Entre novamente para continuar' }, // código real vem de auth [ASSUMIDO]
};
```

- [ ] Tabela completa e coberta por teste: todo código da seção 5 da spec tem entrada e mensagem literal igual
- [ ] Mensagem não bloqueante nunca apaga filtros nem o conteúdo anterior
- [ ] Mostrar o `correlationId` em falhas 503 (texto pequeno, copiável)
- [ ] `role="alert"` em erros e `role="status"` em avisos

## 5. Padrões transversais

**Abas acessíveis (ARIA tablist)**

```html
<div role="tablist" aria-label="Visões do painel">
  @for (tab of tabs(); track tab.id) {
    <button role="tab" [id]="'tab-' + tab.id" [attr.aria-selected]="tab.id === active()"
            [attr.aria-controls]="'panel-' + tab.id" [tabindex]="tab.id === active() ? 0 : -1"
            (click)="select(tab.id)" (keydown)="onKey($event)">{{ tab.label }}</button>
  }
</div>
<div role="tabpanel" [id]="'panel-' + active()" [attr.aria-labelledby]="'tab-' + active()"><ng-content /></div>
```

- [ ] Setas esquerda e direita movem o foco entre abas; Home e End vão às pontas

**Gráfico com alternativa em tabela (AC-23)**

```html
<figure>
  <figcaption id="trend-cap">Evolução da taxa de ocupação, últimos seis meses</figcaption>
  <svg role="img" aria-labelledby="trend-cap trend-desc">...</svg>
  <p id="trend-desc" class="sr-only">{{ summary() }}</p>
  <details><summary>Ver dados em tabela</summary><app-data-table-alt [rows]="rows()" /></details>
</figure>
```

- [ ] Nenhum gráfico depende só de cor: série do ano anterior é tracejada, e há rótulo de valor
- [ ] Foco visível em todos os controles; ordem de tabulação segue a ordem visual
- [ ] Alvos de toque com ao menos 36 px de altura

**Formatação (pt-BR)**
- [ ] Percentual com 1 casa e vírgula (`32,5%`), milhar com ponto (`1.842`), datas `dd/MM/yyyy`
- [ ] `ProtectedValueComponent` mostra "menos de 5" (nunca "0" nem vazio) quando `suppressed`

**Responsivo**
- [ ] Abaixo de 760 px: KPIs em 2 colunas, gráficos empilhados, tabelas com rolagem horizontal interna
- [ ] A página nunca rola na horizontal

## 6. Ordem de implementação sugerida

1. [ ] Tokens, `PageHeader`, `KpiCard`, `InlineAlert`, `ErrorState`, `ProtectedValue` (blocos pequenos e testáveis)
2. [ ] Rotas, guard e `DashboardStore` (já descritos no plano técnico, Fase 6)
3. [ ] Tela 01 completa com dados reais do endpoint `overview`
4. [ ] Tela 03 (reaproveita KPIs e tabela)
5. [ ] Tela 02 e UC-04
6. [ ] Tela 04 (filtros, `FormArray`, comparação)
7. [ ] Tela 05 (relatório) por último, pois depende da decisão Q12
8. [ ] Revisão de acessibilidade e contraste de todas as telas

## 7. Checkpoints e Definition of Done

- [ ] **CP-A** (após o item 3): tela 01 passa nos testes de comportamento e no teste de contraste dos tokens
- [ ] **CP-B** (após o item 6): fluxo painel, detalhe, filtros e comparação navegável de ponta a ponta com a API real
- [ ] **CP-C** (após o item 7): relatório, exceções e janela de retenção completos
- [ ] Todas as telas conferidas contra `prototipos/previews/*.png` (diferenças aprovadas listadas abaixo)
- [ ] AC-01 a AC-23 da spec atendidos no frontend (os que se aplicam)
- [ ] Nenhum `confirm()`, `alert()` ou `prompt()`
- [ ] `pnpm test`, `pnpm typecheck`, lint estrito e `pnpm build` verdes

### Diferenças aprovadas entre protótipo e implementação

_Preencher durante a implementação._

- (vazio)

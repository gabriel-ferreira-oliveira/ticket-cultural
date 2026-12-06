---
feature: painel-indicadores
origem: CU03 v1.2 (05/12/2026) e RF003 (RF003.01 a RF003.09)
status: implementado em 06/12/2026 com identidade SECULT aplicada; validação pendente
decisoes: docs/cu03-decisoes.md
plano: specs/plan/painel-indicadores-plan.md
protótipo: prototipos/*.dc.html
---

# Painel de Indicadores · Especificação de negócio

**Legenda.** **[DECISÃO]** é uma decisão de projeto registrada em `docs/cu03-decisoes.md`. Todas as decisões de negócio foram confirmadas em 05/12/2026. A identidade visual SECULT foi aplicada em 06/12/2026 (teal `#117871`, papel quente e latão); a pesquisa e a alternativa de co-brand UEG estão em `docs/paleta-e-identidade.md`. Nada nesta spec depende de módulo de Evento ou Ingresso já implementado: a porta `DashboardDataPort` isola a fonte de dados.

## 1. Visão geral e atores

O painel permite ao Administrador da SECULT acompanhar o desempenho dos eventos da Quarta Cultural e o perfil do público atendido, em quatro visões: ocupação, perfil demográfico, acessibilidade e retenção. Os indicadores são calculados a partir de eventos, ingressos, assentos e cadastro de público (titulares e dependentes). Ninguém digita ou altera valores. O painel é somente de consulta.

### 1.1 Atores e permissões

| Permissão (`recurso:acao`) | Administrador | Funcionário | Sem sessão |
| --- | :---: | :---: | :---: |
| `dashboard:read` (painel, filtros, comparação, detalhe) | sim | não | não |
| `dashboard:report` (gerar relatório analítico) | sim | não | não |
| `dashboard:settings` (janela de retenção) | sim | não | não |

O Funcionário não vê o item de menu nem acessa rotas ou endpoints. Acesso direto recebe 403. Sessão ausente ou expirada recebe 401 e leva ao login. Toda negação é registrada.

### 1.2 Escopo

- **Dentro:** os três cenários do CU03 (UC003.1 a UC003.3), RF003.01 a RF003.09, a configuração da janela de retenção (RF003.05) e o log de acesso.
- **Fora:** alterar dados de eventos, ingressos, assentos ou público; exportar relatório em PDF nesta versão; usar provedor externo de IA no relatório; criar telas de Evento, Ingresso, Espectador ou Dependente.

### 1.3 Rastreabilidade

| Requisito | Caso de uso | Regras |
| --- | --- | --- |
| RF003.01 painel gráfico | UC-01 | RN-02, RN-03, RN-24 |
| RF003.02 ocupação | UC-01 (A1, A2, A6) | RN-04 a RN-09 |
| RF003.03 perfil demográfico | UC-01 (A3) | RN-10 a RN-13, RN-17 |
| RF003.04 acessibilidade | UC-01 (A4) | RN-12, RN-13, RN-17 |
| RF003.05 retenção | UC-01 (A5), UC-04 | RN-14 a RN-16 |
| RF003.06 filtrar e comparar | UC-02 | RN-18 a RN-21 |
| RF003.07 relatório | UC-03 | RN-23, RN-25 |
| RF003.08 controle de acesso | todos | RN-01, RN-26 |
| RF003.09 atualizar | UC-01 (A8) | RN-03, RN-27 |

## 2. Modelagem de dados

Tipos: `UUID`, `Date` (instante, UTC), `date` (só dia, sem hora), `boolean`, `string`, `string[]`, `int`. Obrigatório = não nulo.

### 2.1 Entidades consumidas (somente leitura, pertencem a outros módulos)

O repositório ainda não implementa Evento, Ingresso, Espectador e Dependente. O adapter de demonstração devolve fatos equivalentes aos abaixo. O adapter SQL futuro deve respeitar os mesmos campos.

| Entidade | Campos usados |
| --- | --- |
| `Evento` | `id` UUID · `titulo` string · `categoriaId` UUID · `inicio` Date · `status` `NAO_INICIADO`\|`EM_ANDAMENTO`\|`CONCLUIDO`\|`CANCELADO`\|`DESABILITADO` · `teatroId` UUID · `deletedAt` Date\|null |
| `Ingresso` | `id` UUID · `eventoId` UUID · `assentoId` UUID · `pessoaId` UUID (titular ou dependente) · `status` `VALIDO`\|`CANCELADO` · `emitidoEm` Date · `canceladoEm` Date\|null |
| `Assento` | `id` UUID · `teatroId` UUID · `identificacao` string · `tipo` `SIMPLES`\|`DUPLO`\|`CADEIRANTE` · `preferencial` boolean · `deletedAt` Date\|null |
| `BloqueioAssento` | `id` UUID · `assentoId` UUID · `motivo` `MANUTENCAO`\|`RESERVA` · `abrangencia` `TODOS`\|`EVENTO` · `eventoId` UUID\|null · `desbloqueadoEm` Date\|null |
| `Espectador` (titular) | `id` UUID · `dataNascimento` date · `bairro` string\|null · `cep` string\|null · `tiposDeficiencia` `TipoDeficiencia[]` · `deletedAt` Date\|null |
| `Dependente` | `id` UUID · `espectadorId` UUID · `dataNascimento` date · `tiposDeficiencia` `TipoDeficiencia[]` · `deletedAt` Date\|null |

Enumerações compartilhadas em `@repo/utils`: `PeriodPreset` = `ONE_MONTH`, `TWO_MONTHS`, `SIX_MONTHS`, `ONE_YEAR`, `CUSTOM`. `AgeBand` = `AGE_0_12`, `AGE_13_17`, `AGE_18_29`, `AGE_30_44`, `AGE_45_59`, `AGE_60_PLUS`. `TipoDeficiencia` = `VISUAL`, `AUDITIVA`, `MOBILIDADE_REDUZIDA`, `OUTRA`. `RetentionUnit` = `DAY`, `MONTH`, `YEAR`. `ComparisonKind` = `EVENTS`, `CATEGORIES`, `PERIODS`.

### 2.2 Entidades novas desta feature

**`DashboardSettings`** (linha única, global [DECISÃO D-06 e D-11])

| Campo | Tipo | Obrig. | Default | Regra |
| --- | --- | :---: | --- | --- |
| `id` | UUID | sim | gerado | chave; só pode existir 1 linha |
| `defaultPeriodPreset` | `PeriodPreset` | sim | `SIX_MONTHS` | não aceita `CUSTOM` |
| `windowValue` | int | sim | 12 | `>= 1` |
| `windowUnit` | `RetentionUnit` | sim | `MONTH` | |
| `version` | int | sim | 1 | incrementa a cada atualização |
| `updatedBy` | UUID\|null | não | null | usuário que alterou |
| `updatedAt` | Date | sim | agora | |

A janela equivalente deve ficar entre 1 dia e 10 anos (3.650 dias aproximados). O período padrão pode ser `ONE_MONTH`, `TWO_MONTHS`, `SIX_MONTHS` ou `ONE_YEAR`; `CUSTOM` não é aceito como padrão. A alteração é feita pelo Administrador em `PUT /dashboard/settings` e vale para todos os usuários.

**`DashboardAccessLog`** (append-only, sem update nem delete)

| Campo | Tipo | Obrig. | Default | Regra |
| --- | --- | :---: | --- | --- |
| `id` | UUID | sim | gerado | |
| `userId` | UUID\|null | não | null | null quando não há sessão |
| `action` | `VIEW`\|`REFRESH`\|`FILTER`\|`COMPARE`\|`EVENT_DETAIL`\|`REPORT`\|`SETTINGS_UPDATE` | sim | | |
| `outcome` | `SUCCESS`\|`DENIED`\|`FAILED` | sim | | |
| `parameters` | object (jsonb) | sim | `{}` | só filtros e escolhas; nunca dados pessoais |
| `errorCode` | string\|null | não | null | |
| `correlationId` | string\|null | não | null | o mesmo exibido ao usuário na falha |
| `occurredAt` | Date | sim | agora | |

### 2.3 Modelos de leitura (contratos em `@repo/utils`)

Datas trafegam como string ISO (`YYYY-MM-DD` ou ISO 8601). Percentuais são number de 0 a 100 com uma casa.

| DTO | Campos |
| --- | --- |
| `DashboardFilter` | `preset: PeriodPreset` (default `SIX_MONTHS`) · `startDate?: string` e `endDate?: string` (obrigatórios se `CUSTOM`) · `categoryIds?: UUID[]` · `ageBands?: AgeBand[]` · `neighborhoods?: string[]` · `postalCodes?: string[]` · `disabilityTypes?: TipoDeficiencia[]` |
| `ProtectedCount` | `value: number \| null` · `suppressed: boolean` (se `suppressed`, `value` é null; RN-17) |
| `EventOccupancy` | `eventId` UUID · `name` · `startsAt` · `categoryId` · `categoryName` · `netCapacity: int` · `blockedSeats: int` · `issuedTickets: int` · `validTickets: int` · `occupancyRate: number\|null` · `predominantAgeBand: AgeBand\|null` · `isPartial: boolean` |
| `TrendPoint` | `bucketStart: string` · `granularity: 'WEEK'\|'MONTH'` · `occupancyRate: number\|null` |
| `DashboardOverview` | `generatedAt` · `range{start,end}` · `kpis{averageOccupancyRate, validTickets, eventCount, retentionRate, peopleWithDisability: ProtectedCount}` · `events: EventOccupancy[]` · `trend: TrendPoint[]` · `previousYearTrend: TrendPoint[]\|null` · `insufficientData: boolean` |
| `AgeDistribution` | `items[{ageBand, count: ProtectedCount}]` · `predominantAgeBand\|null` |
| `LocationDistribution` | `items[{neighborhood\|'NOT_INFORMED', postalCode\|null, count: ProtectedCount}]` |
| `AccessibilityIndicator` | `totalPeople: ProtectedCount` · `byType[{type, count: ProtectedCount}]` |
| `RetentionIndicator` | `rate: number\|null` · `baseSize` e `returned: ProtectedCount` · `window{value,unit}` · `mostFrequentAgeBand\|null` |
| `EventDetail` | `EventOccupancy` + `bySeatType[{seatType, registered, occupied, blocked, available}]` + `ageDistribution` + `peopleWithDisability: ProtectedCount` |
| `ComparisonResult` | `kind` · `items[{id, label, occupancyRate, predominantAgeBand, peopleWithDisability: ProtectedCount}]` |
| `AnalyticalReport` | `title` · `generatedAt` · `generatedBy` · `parameters` · `eventsConsidered[{id,name}]` · `sections[{heading, body}]` · `conclusions: string[]` · `reviewNotice: string` |

## 3. Regras de negócio e restrições

### Acesso, leitura e cálculo

- **RN-01 Acesso.** Só o Administrador acessa. Funcionário e sem sessão são negados. O item de menu não aparece para o Funcionário (RF003.08).
- **RN-02 Somente leitura.** Nenhum endpoint do painel altera evento, ingresso, assento ou cadastro. As únicas escritas são `DashboardSettings` e `DashboardAccessLog`.
- **RN-03 Cálculo sob demanda.** Cada requisição recalcula e devolve `generatedAt`. Trocar entre barras e linhas é só no cliente e não chama a API (RF003.09).
- **RN-04 Escopo de eventos [DECISÃO D-05].** Entram eventos não excluídos, não cancelados e não desabilitados com início dentro do período. Evento futuro aparece na lista e no detalhe com `isPartial = true`, mas fica fora dos indicadores agregados (médias, tendência, retenção, perfil e acessibilidade), para que o KPI e a visão usem o mesmo conjunto elegível.
- **RN-05 Capacidade líquida.** `netCapacity` = assentos ativos do teatro − assentos distintos com bloqueio ativo que alcança o evento (`TODOS` ou `eventoId` igual ao do evento). Vale para manutenção e reserva.
- **RN-06 Taxa de ocupação do evento [DECISÃO D-04].** `validTickets ÷ netCapacity × 100`, arredondada a uma casa (meio para cima). `netCapacity = 0` resulta em `null`. Ingresso cancelado não conta. `issuedTickets` é exibido separado de `validTickets`. Exemplo: 126 ÷ 388 = 32,5%.
- **RN-07 Ocupação média do período [DECISÃO D-04].** `Σ validTickets ÷ Σ netCapacity` dos eventos elegíveis (não parciais). A média simples das taxas distorce eventos de capacidade diferente.
- **RN-08 Tendência.** Série por mês, ou por semana quando o preset é `ONE_MONTH`. Cada ponto usa a fórmula da RN-07 sobre os eventos do intervalo.
- **RN-09 Ano anterior.** Compara um mês com o mesmo mês do ano anterior. Se o mês anterior não tiver evento elegível, a API responde `DASHBOARD_NO_PRIOR_YEAR_DATA`; a tela mantém o painel e mostra o aviso.
- **RN-27 Tempo.** O painel responde em até 5 segundos para consultas de até 24 meses. O relatório responde em até 30 segundos. O front mostra carregamento com `aria-busy` e, em caso de estouro, a mensagem de falha com código de correlação.

### Público

- **RN-10 Faixa etária [DECISÃO D-08].** Idade na data do evento (data local America/Sao_Paulo). Faixas: 0 a 12, 13 a 17, 18 a 29, 30 a 44, 45 a 59, 60 ou mais. A predominante é a de maior contagem; empate vence a mais jovem.
- **RN-11 Localização.** Bairro e CEP do titular; o dependente herda os do titular. Ausente vira `NOT_INFORMED` e nunca é descartado em silêncio.
- **RN-12 Unidade de contagem [DECISÃO D-07].** Perfil, acessibilidade e retenção contam pessoas distintas (`pessoaId`) com ingresso válido no escopo. Titular e dependente são pessoas distintas.
- **RN-13 Acessibilidade.** Conta titulares e dependentes com ao menos uma deficiência atendidos. Pessoa com dois tipos conta em cada tipo, então a soma por tipo pode superar o total.
- **RN-14 Retenção [DECISÃO D-10].** Base = pessoas distintas com ao menos um ingresso válido no período. Retornou = tem ingresso válido em outro evento até `janela` depois do primeiro evento dessa pessoa no período. Taxa = retornaram ÷ base × 100. Base zero resulta em `null`.
- **RN-15 Configurações [DECISÃO D-06 e D-11].** O período padrão e a janela de retenção são globais. O período padrão inicial é 6 meses e aceita 1 mês, 2 meses, 6 meses ou 1 ano. A janela padrão é 12 meses e aceita 1 dia a 10 anos. Só o Administrador altera. As configurações valem para o painel e para os relatórios, usam `version` (conflito vira 409) e são registradas em log.
- **RN-16 Mesmo evento.** Um segundo ingresso da mesma pessoa para o mesmo evento não conta como retorno.
- **RN-17 Grupos pequenos (LGPD) [DECISÃO D-09].** Em contagens de pessoas (perfil, localização, acessibilidade, retenção e detalhe), valor entre 1 e 4 vira `suppressed`. Se exatamente uma célula de uma distribuição for suprimida, suprime-se também a menor das restantes (supressão complementar), para o valor não ser deduzido pelo total. Vale para tela, filtros, comparação e relatório.

### Filtros, comparação, relatório e logs

- **RN-18 Filtros [DECISÃO D-19].** São combináveis e opcionais. `CUSTOM` exige as duas datas, com `startDate <= endDate`. Filtros de público recortam a população contada, e a lista mostra só eventos com ao menos uma pessoa do recorte. A taxa de ocupação do evento continua sendo a do evento inteiro.
- **RN-19 Comparação [DECISÃO D-12].** De 2 a 5 itens do mesmo `ComparisonKind`, sem repetição. Em `PERIODS`, cada período é válido por si, e um mês pode ser comparado com o mesmo mês do ano anterior.
- **RN-20 Lista de eventos [DECISÃO D-18].** Ordenação por nome, data, taxa de ocupação ou faixa predominante, em `asc` ou `desc` (padrão: data `desc`). Paginação de 20.
- **RN-21 Dados insuficientes.** Sem evento elegível ou sem ingresso válido no recorte, o overview responde 200 com `insufficientData = true` e sem séries. Não é erro.
- **RN-22 Detalhe do evento [DECISÃO D-20].** Capacidade total e líquida, bloqueados, emitidos, válidos, taxa de ocupação, faixa predominante, PcD atendidas e ocupação por tipo de assento.
- **RN-23 Relatório [DECISÃO D-14].** Período obrigatório. Categoria ou evento é opcional e mutuamente exclusivo. Sem os dois, considera todos os eventos do período. Usa apenas indicadores já calculados, agregados e protegidos pela RN-17. O texto vem de uma porta `ReportGeneratorPort`; a v1 usa regras determinísticas, sem provedor externo. O relatório traz período, filtros, eventos considerados, data e hora, autor e aviso de revisão humana.
- **RN-24 Acessibilidade da interface [DECISÃO D-17].** Cada gráfico tem alternativa em tabela, contraste mínimo 4,5:1, navegação por teclado, foco visível e nenhuma informação depende só de cor (WCAG 2.1 AA).
- **RN-25 Geração do relatório [DECISÃO D-15].** A geração mostra progresso e permite cancelar antes de concluir. Tempo limite de 30 segundos. Falha ou estouro mostram a mensagem de erro com código de correlação. PDF fica fora da v1.
- **RN-26 Logs [DECISÃO D-28].** Toda consulta, negação e falha grava `DashboardAccessLog`. `parameters` guarda só filtros. Falha ao gravar log de leitura vai ao log técnico e não bloqueia a resposta.
- **RN-28 Concorrência.** Cada requisição de leitura usa um único snapshot consistente. No adapter SQL, transação somente leitura com isolamento `REPEATABLE READ`.
- **RN-29 Soft-delete.** Registros com `deletedAt` são ignorados. Exceção: ingresso de cadastro excluído ou anonimizado continua contando na ocupação, e a pessoa vira `NOT_INFORMED` no perfil.

## 4. Casos de uso e fluxos

### UC-01 Visualizar painel (UC003.1)

**Ator:** Administrador · **Pré:** autenticado com `dashboard:read` · **Pós:** painel exibido, nada alterado, consulta registrada.

1. O ator acessa o menu “Painel de Indicadores”. O front só mostra o item com `dashboard:read`.
2. O front lê `GET /dashboard/settings`, usa `defaultPeriodPreset` (inicialmente 6 meses) e chama `GET /dashboard/overview` com o filtro padrão (todas as categorias) e `trigger=OPEN`.
3. O sistema verifica a permissão, resolve o período, lê o snapshot e calcula os indicadores. Enquanto isso, a tela mostra carregamento.
4. O sistema responde e registra o log. O front exibe KPIs, barras por evento e tendência.
5. O ator analisa os indicadores e sai.

**Alternativos**

- **A1 Período.** O ator escolhe 1 mês, 2 meses, 6 meses, 1 ano ou Personalizado. O front refaz o `GET` com o novo `preset` e exibe a tendência.
- **A2 Ano anterior.** O ator marca “Comparar com o ano anterior” e escolhe o mês. O resultado vem em `previousYearTrend`.
- **A3, A4, A5 Visões.** Perfil do público (`GET /dashboard/profile`), Acessibilidade (`GET /dashboard/accessibility`) e Retenção (`GET /dashboard/retention`), todas com o filtro vigente.
- **A6 Detalhe.** O ator clica em um evento e chama `GET /dashboard/events/:eventId`. “Voltar” retorna ao painel mantendo o filtro.
- **A7 Tipo de gráfico.** Barras ou linhas, só no cliente.
- **A8 Atualizar.** Refaz o `GET` com `trigger=REFRESH` e mostra o novo “Atualizado em”.
- **A9 Janela de retenção.** Segue o UC-04.

**Exceções**

- **E1 Acesso negado.** Sem sessão ou sessão expirada: 401 e “Sua sessão expirou. Entre novamente para continuar”, com ação “Ir para o login”. Funcionário: 403 e “Você não possui permissão para acessar o painel de indicadores”, com ação “Voltar”. A tentativa é registrada.
- **E2 Falha ao carregar.** 503 com “Não foi possível carregar os indicadores. Tente novamente”. O painel anterior não é apagado; o botão “Tentar novamente” refaz a consulta.
- **E3 Dados insuficientes.** 200 com `insufficientData = true` e “Não há dados suficientes para gerar os indicadores”. A tela mantém os filtros.
- **E4 Sem ano anterior.** A opção é desabilitada com dica. Se a consulta for forçada, 422 com “Não há dados do ano anterior para o mês selecionado” e o painel atual é mantido.
- **E5 Janela de retenção inválida.** 422 com “Informe um número inteiro maior que zero dentro do limite permitido”.

### UC-02 Filtrar e comparar (UC003.2)

1. O ator acessa o painel. A área de filtros já está visível.
2. O ator informa um ou mais critérios (categoria, faixa etária, período, localização, deficiência).
3. O ator clica em “Aplicar filtros”.
4. O front valida o período e chama `GET /dashboard/events` com ordenação e página.
5. O sistema lista os eventos com taxa de ocupação e faixa predominante. Lista vazia é sucesso com `items = []`.
6. O ator escolhe o tipo de comparação (Eventos, Categorias ou Períodos), marca de 2 a 5 itens e clica em “Comparar”.
7. O front chama `POST /dashboard/comparisons`. O sistema valida a seleção e devolve gráfico e quadro comparativo.

**Alternativos:** limpar filtros (volta ao padrão), ordenar, detalhar um evento e voltar mantendo a lista filtrada. A comparação com o mesmo mês do ano anterior segue o A2 do UC-01.

**Exceções:** período inválido mantém os valores e volta ao passo 2; nenhum evento encontrado não é erro e oferece “Limpar filtros”; seleção insuficiente mantém a seleção e volta ao passo 6; falha de consulta mantém os filtros e oferece “Tentar novamente”; acesso negado segue a RT-01.

### UC-03 Gerar relatório analítico (UC003.3)

1. O ator clica em “Gerar relatório”. O formulário vem preenchido com os filtros do painel e pode ser revisado.
2. O ator informa período (obrigatório), categoria ou evento (opcionais e exclusivos) e, se quiser, outro período para comparar. Clica em “Gerar”.
3. O front chama `POST /dashboard/reports`. O sistema valida a permissão `dashboard:report` e os parâmetros e reúne os indicadores protegidos.
4. A porta `ReportGeneratorPort` produz o texto. A tela mostra progresso e permite cancelar.
5. O sistema registra o log e devolve o `AnalyticalReport`.
6. O ator revisa o relatório. “Alterar parâmetros” reabre o formulário com os valores usados. “Fechar” volta ao painel.

**Exceções:** parâmetros inválidos destacam o campo e mantêm o formulário; dados insuficientes não geram o relatório e mantêm o formulário; falha ou estouro de 30 segundos mostram a mensagem de falha e permitem tentar novamente; acesso negado segue a RT-01.

### UC-04 Configurar período padrão e janela de retenção (novo, RF003.05 e RF003.09)

1. O ator abre “Configurações do painel”, na visão Retenção ou no menu de configurações.
2. O ator escolhe o período padrão e informa a janela de retenção (valor e unidade).
3. O front chama `PUT /dashboard/settings` com a `version` que leu.
4. O sistema valida as duas configurações, atualiza com concorrência otimista e registra o log.
5. O front recarrega o painel e aplica o novo período padrão na próxima abertura.

## 5. Cenários de erro

| Código | Condição | Comportamento | HTTP | Mensagem |
| --- | --- | --- | :---: | --- |
| `DASHBOARD_ACCESS_DENIED` | Funcionário ou perfil sem permissão | Nega, registra `DENIED`, não devolve indicador | 403 | Você não possui permissão para acessar o painel de indicadores |
| `UNAUTHORIZED` | Sem sessão ou sessão expirada | Redireciona ao login | 401 | Sua sessão expirou. Entre novamente para continuar |
| `DASHBOARD_DATA_LOAD_FAILED` | Falha de banco ao consolidar | Registra `FAILED` com `correlationId` e devolve o código | 503 | Não foi possível carregar os indicadores. Tente novamente |
| `DASHBOARD_FILTER_FAILED` | Falha ao consultar com filtros | Idem, mantendo os filtros na tela | 503 | Não foi possível aplicar os filtros. Tente novamente |
| `DASHBOARD_INVALID_PERIOD` | `startDate > endDate` ou `CUSTOM` sem as duas datas | Rejeita sem executar. O front mantém os valores digitados | 422 | A data inicial não pode ser posterior à data final |
| `DASHBOARD_NO_PRIOR_YEAR_DATA` | Mês do ano anterior sem evento elegível | Responde o erro. O front mantém o painel e mostra o aviso | 422 | Não há dados do ano anterior para o mês selecionado |
| `DASHBOARD_COMPARISON_INVALID_SELECTION` | Menos de 2, mais de 5, repetidos ou tipos misturados | Rejeita. O front mantém a seleção | 422 | Selecione de dois a cinco eventos, categorias ou períodos do mesmo tipo para comparar |
| `DASHBOARD_REPORT_PERIOD_REQUIRED` | Relatório sem período | Rejeita. O front destaca o campo | 422 | Informe o período do relatório |
| `DASHBOARD_REPORT_INSUFFICIENT_DATA` | Sem dados para os parâmetros | Não gera, mantém o formulário | 422 | Não há dados suficientes para gerar o relatório no período informado |
| `DASHBOARD_REPORT_FAILED` | Falha do gerador ou do banco | Registra `FAILED` | 503 | Não foi possível gerar o relatório. Tente novamente |
| `DASHBOARD_RETENTION_WINDOW_INVALID` | Valor fora de 1 dia a 10 anos ou não inteiro | Rejeita | 422 | Informe um número inteiro maior que zero dentro do limite permitido |
| `DASHBOARD_SETTINGS_CONFLICT` | `version` diferente da atual | Rejeita sem gravar e devolve a versão atual | 409 | A configuração foi alterada por outro usuário. Confira o valor atual e tente novamente |

Não são erros: lista de eventos vazia (200, `items = []`, a tela mostra “Nenhum evento encontrado para os filtros informados”) e `insufficientData` (200, a tela mostra “Não há dados suficientes para gerar os indicadores”).

## 6. Critérios de aceitação

**Status da verificação.** A implementação foi validada com Administrador e com os gates automatizados; os critérios abaixo permanecem como roteiro de aceitação. O teste com Funcionário e o e2e autenticado completo ainda não foram executados.

### Acesso e log

- [ ] AC-01 Administrador abre o painel e vê KPIs, barras por evento e tendência dos últimos 6 meses.
- [ ] AC-02 Funcionário não vê o item de menu. Por URL ou API direta recebe 403 com `DASHBOARD_ACCESS_DENIED`, e a tentativa fica em `DashboardAccessLog` com `outcome = DENIED`.
- [ ] AC-03 Sem sessão ou com sessão expirada a API responde 401 e o front leva ao login.
- [ ] AC-04 Nenhum endpoint do painel (exceto settings e log) altera tabela de outro módulo.
- [ ] AC-05 Cada consulta, negação e falha gera um registro de log com filtros e sem dados pessoais.

### Ocupação

- [ ] AC-06 Evento com 390 assentos, 2 bloqueados e 126 ingressos válidos mostra capacidade 388 e taxa 32,5%.
- [ ] AC-07 Ingresso cancelado não eleva a ocupação e o valor emitido aparece separado do válido.
- [ ] AC-08 Evento futuro aparece com marca “parcial” e não entra na média nem na tendência.
- [ ] AC-09 A ocupação média é `Σ válidos ÷ Σ capacidade líquida` e difere da média simples quando as capacidades diferem.
- [ ] AC-10 Trocar barras por linhas não gera requisição de rede.
- [ ] AC-11 “Atualizar” recalcula, registra `REFRESH` e muda o horário exibido.

### Público

- [ ] AC-12 Uma pessoa que nasceu entre a compra e o evento é classificada pela idade na data do evento.
- [ ] AC-13 Cadastro sem CEP ou bairro aparece como “Não informado” e conta no total.
- [ ] AC-14 Grupo com 1 a 4 pessoas é exibido como “menos de 5” em tela e no relatório, com supressão complementar quando só uma célula é suprimida.
- [ ] AC-15 A acessibilidade soma titulares e dependentes e indica que a soma por tipo pode superar o total.
- [ ] AC-16 Alterar a janela de retenção para 6 meses recalcula a taxa. Duas edições simultâneas resultam em um 409.

### Filtros, comparação e relatório

- [ ] AC-17 `startDate > endDate` devolve 422 e mantém os campos preenchidos.
- [ ] AC-18 A comparação rejeita 1 item, 6 itens, repetidos e tipos misturados. A tela impede a mistura pelas abas.
- [ ] AC-19 Comparar um mês com o mesmo mês do ano anterior sem eventos mostra o aviso sem perder o painel.
- [ ] AC-20 O relatório sem período é rejeitado com o campo destacado, e com período mostra autor, data, hora e eventos considerados.
- [ ] AC-21 O relatório não contém nome, CPF, telefone nem contagens abaixo do limite.
- [ ] AC-22 Falha simulada do banco mostra a mensagem do cenário correspondente e o código de correlação.

### Acessibilidade e UI

- [ ] AC-23 Cada gráfico tem alternativa em tabela, navegação por teclado e não depende só de cor (WCAG 2.1 AA).
- [ ] AC-24 O painel responde em até 5 segundos para 24 meses de dados e o relatório em até 30 segundos, com carregamento visível.
- [ ] AC-25 A lista pagina de 20 em 20 e ordena por data decrescente por padrão.

## 7. Requisitos de UI/UX

Protótipo de referência: `prototipos/*.dc.html` (6 telas: 01 painel, 02 perfil/acessibilidade/retenção, 03 detalhe, 04 filtros e comparação, 05 relatório, 06 exceções).

- **Layout.** Cabeçalho com título, “Atualizado em”, Atualizar e Gerar relatório. Faixa de 4 KPIs. Filtros com período em botões segmentados. Abas Ocupação, Perfil do público, Acessibilidade e Retenção, com alternância Barras/Linhas.
- **Comparação.** Abas Eventos, Categorias e Períodos, o que impede mistura de tipos. Seleção de 2 a 5 itens.
- **Estados.** Carregamento, vazio, dados insuficientes e erro com ação (Tentar novamente, Corrigir, Limpar filtros, Ir para o login). Falha não encerra a tela nem apaga os filtros.
- **Modais customizados.** Nunca `confirm()`. Descartar parâmetros do relatório usa modal próprio.
- **Acessibilidade.** Tabela alternativa por gráfico, contraste mínimo 4,5:1, foco visível, rótulos em todos os campos.
- **Visual.** Identidade SECULT aplicada em 06/12/2026: teal `#117871` para ação/seleção, teal profundo `#0A4F4A` na faixa de cabeçalho, papel `#F6F1E7`, superfícies `#FFFCF6`, bordas `#E2D9C8` e latão `#B07A3A` como régua/“parcial”. Títulos em serifa de sistema, corpo em sans, uma única cor de ação. A pesquisa e a alternativa de co-brand UEG estão em `docs/paleta-e-identidade.md`.

## 8. Documentação do CU03

As lacunas L1 a L13 e as correções C1 a C15 foram resolvidas em 05/12/2026. As decisões de negócio foram confirmadas na mesma data e não havia pendência de negócio para iniciar a implementação. O registro está em `docs/cu03-decisoes.md`. O CU03 v1.2 e o RF003 foram atualizados para refletir as decisões.

## 9. Decisões confirmadas

As cinco decisões de negócio foram confirmadas em 05/12/2026. Nenhuma delas bloqueia a implementação.

| # | Pergunta | Decisão confirmada | Impacto |
| --- | --- | --- | --- |
| Q1 | Período padrão do painel | 6 meses, configurável globalmente | Baixo: configuração |
| Q2 | Limite mínimo de pessoas por recorte | 5 | Baixo: constante e testes |
| Q3 | Eventos futuros e cancelados entram nas médias | Futuros parciais fora; cancelados fora | Médio: regra de elegibilidade |
| Q4 | Janela de retenção global ou por usuário | Global | Médio: modelo e migração |
| Q5 | Relatório precisa de exportação em PDF | Fora da v1 | Médio: nova rota e adapter |

A paleta SECULT foi aplicada em 06/12/2026: teal, papel quente e latão; a UEG não é usada. A troca fica centralizada nos tokens do painel.

## 10. Restrição de implementação

O repositório ainda não tem Evento, Ingresso, Espectador e Dependente. A implementação usa `DashboardDataPort` com um adapter de demonstração determinístico. Quando os módulos existirem, troca-se o adapter sem alterar domínio, casos de uso, contratos ou UI. A decisão está registrada na ADR-012.

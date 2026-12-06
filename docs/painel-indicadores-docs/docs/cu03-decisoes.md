# CU03 · decisões, correções e rastreabilidade

Data: 05/12/2026.

Status: fechado. Não há pendência de negócio ou técnica para iniciar a implementação.

Este documento fecha as lacunas L1 a L13 e as correções C1 a C15 de `cu03-lacunas-e-correcoes.md`. Cada decisão recebe um ID estável (`D-xx` para negócio, `T-xx` para técnica) e aponta onde foi aplicada.

As respostas da cliente estão na seção 5 e foram confirmadas em 05/12/2026. Mudar uma decisão depois é uma alteração de configuração ou de regra, não uma reescrita do caso de uso.

## 1. Decisões de negócio

| ID | Tema | Decisão | Origem |
| --- | --- | --- | --- |
| D-01 | Acesso | Só o Administrador com `dashboard:read` acessa o painel. O Funcionário não vê o item de menu. Acesso direto por endereço ou API responde 403 com a mensagem “Você não possui permissão para acessar o painel de indicadores”. Sessão ausente ou expirada responde 401 e leva ao login. Toda negação é registrada. | C5, L? |
| D-02 | Exceções | Nenhuma exceção de validação, filtro ou geração encerra a tela. O sistema mantém os valores informados, mostra a mensagem no ponto do fluxo e oferece a ação que resolve o problema. Só a negação de acesso encerra o caso de uso. | C4 |
| D-03 | Atualização | Os indicadores são calculados ao abrir o painel e ao acionar “Atualizar”. Trocar entre barras e linhas não dispara requisição. O painel mostra “Atualizado em” com data e hora do cálculo. | C2, L7 |
| D-04 | Ocupação | Taxa de ocupação = ingressos válidos ÷ (capacidade total − assentos bloqueados ativos no evento) × 100, com uma casa decimal. Ingresso cancelado não conta. A quantidade emitida aparece separada da válida. Espaços para cadeirante entram na capacidade. | C1 |
| D-05 | Escopo de eventos | Eventos cancelados ou excluídos não entram. Eventos futuros aparecem na lista e no detalhe com o selo “parcial”, mas ficam fora dos indicadores agregados (médias, tendência, retenção, perfil e acessibilidade), para manter o mesmo conjunto elegível em todas as visões. O período considera a data e hora de início do evento. | L3 |
| D-06 | Estado inicial | Ao abrir, o painel usa o período padrão configurado, com valor inicial de 6 meses. O padrão é global e pode ser alterado para 1 mês, 2 meses, 6 meses ou 1 ano sem mudar o código. Todas as categorias, visão Ocupação, barras e sem comparação com o ano anterior. | L2 |
| D-07 | Unidade de contagem | Perfil, acessibilidade e retenção contam pessoas distintas. Titular e dependente são pessoas distintas. Uma pessoa que foi a dois eventos conta uma vez no total do período e uma vez em cada evento. | L4 |
| D-08 | Idade | A idade é calculada na data do evento, no fuso America/Sao_Paulo. Faixas: 0 a 12, 13 a 17, 18 a 29, 30 a 44, 45 a 59, 60 ou mais. Empate na faixa predominante vence a faixa mais jovem. | L6 |
| D-09 | Grupos pequenos | Contagens de pessoas entre 1 e 4 são exibidas como “menos de 5”. Quando uma única célula de uma distribuição é suprimida, suprime-se também a menor célula visível, para o valor não ser deduzido pelo total. O limite é 5 e vale para tela, filtros, comparações e relatório. | L5 |
| D-10 | Retenção | A taxa de retenção é a porcentagem de pessoas com ao menos um ingresso válido no período que voltaram a outro evento dentro da janela de retenção. A janela começa no primeiro evento da pessoa no período. Mesmo evento repetido não conta como retorno. Base zero resulta em taxa nula. | C3 |
| D-11 | Janela de retenção | A janela é global, padrão de 12 meses, configurável apenas pelo Administrador em dias, meses ou anos, entre 1 dia e 10 anos. Vale para painel e relatórios. A alteração usa controle de versão e é registrada em log. | L1 |
| D-12 | Comparação | A comparação aceita de 2 a 5 itens do mesmo tipo: eventos, categorias ou períodos. As abas impedem misturar tipos. Um período pode ser comparado com o mesmo período do ano anterior. Itens repetidos são rejeitados. | L8 |
| D-13 | Domínios e dados faltantes | Categorias vêm do cadastro de Categorias. Tipos de deficiência: visual, auditiva, mobilidade reduzida e outra. Cadastro sem data de nascimento, bairro ou CEP aparece como “Não informado” e não é descartado em silêncio. | L9 |
| D-14 | Relatório | O período é obrigatório. Categoria e evento são opcionais e não podem ser usados juntos. “Comparar com outro período” é opcional. Sem categoria ou evento, o relatório considera todos os eventos do período. | C9 |
| D-15 | Geração do relatório | A geração mostra progresso e permite cancelar antes de concluir. O tempo limite é 30 segundos. A v1 usa texto determinístico gerado pelas regras do sistema, sem provedor externo de IA. Exportação em PDF fica fora da v1. | L10, L12, P-035 |
| D-16 | Desempenho | O painel responde em até 5 segundos para consultas de até 24 meses. O relatório responde em até 30 segundos. Acima do limite, a tela mostra a mensagem de falha com código de correlação. | L7 |
| D-17 | Acessibilidade | O painel atende WCAG 2.1 AA: contraste mínimo de 4,5:1, navegação por teclado, foco visível, tabela alternativa para cada gráfico e nenhuma informação transmitida só por cor. | L11 |
| D-18 | Lista de eventos | A ordenação padrão é data decrescente. Clicar no mesmo critério inverte o sentido. A lista pagina de 20 em 20. | L13 |
| D-19 | Filtros | Os filtros valem para gráficos, lista, comparação e relatório. São mantidos ao trocar de visão e ao voltar do detalhe. Nenhum filtro é obrigatório e todos podem ser combinados. | C7 |
| D-20 | Detalhe do evento | O detalhe mostra capacidade total e líquida, assentos bloqueados, ingressos emitidos e válidos, taxa de ocupação, faixa etária predominante, pessoas com deficiência atendidas e ocupação por tipo de assento. | C8 |
| D-21 | Ativação do UC003.2 | A área de filtros já aparece ao abrir o painel. O cenário é ativado ao aplicar um filtro, sem botão “Filtros” separado. | C6 |
| D-22 | Comparação com ano anterior | O fluxo detalhado fica no UC003.1, FA2. O UC003.2 referencia esse fluxo e não repete a regra. | C10 |
| D-23 | Rastreabilidade | O CU03 passa a ter uma matriz RF003.01 a RF003.09 por regra e fluxo, e as exceções indicam o passo de origem. | C11 |
| D-24 | Terminologia | Usar “pessoa com deficiência (PcD)”, “público” para a visão agregada, “titular”, “dependente”, “evento” e “categoria do evento”. A interface usa “SECULT” e “Administrador”. | C12 |
| D-25 | Prioridade do RF003 | A classificação geral continua Média porque o painel não bloqueia a emissão. Os subitens de ocupação, perfil, acessibilidade, filtros e acesso são Alta e precisam ser entregues primeiro. | C13 |
| D-26 | Seções ausentes | O CU03 recebe as seções Tela, Funcionalidade dos botões, Fluxo de navegação e Diagrama de atividades, derivadas dos fluxos e do protótipo. | C14 |
| D-27 | Versão e texto | O CU03 passa para v1.2, 05/12/2026. Pontuação, referências e nomes são padronizados nos três cenários. | C15 |
| D-28 | Registro de acesso | Consultas, atualizações, filtros, comparações, detalhes, relatórios, alterações de janela e negações são registrados com usuário, ação, resultado, parâmetros e data/hora. O log não guarda dado pessoal. Falha ao gravar log de leitura não bloqueia a resposta. | C5, L? |
| D-29 | Dados insuficientes | Sem evento elegível ou sem ingresso válido, o painel responde com sucesso, sem gráficos, e mostra “Não há dados suficientes para gerar os indicadores”. Isso não é erro. | C4 |
| D-30 | Sem ano anterior | Sem dados no mesmo mês do ano anterior, a opção é desabilitada com dica. Se a consulta for forçada, o painel atual é mantido e a mensagem aparece como aviso. | C4, D4 do protótipo |

## 2. Decisões técnicas

| ID | Tema | Decisão | Origem |
| --- | --- | --- | --- |
| T-01 | Permissões | `dashboard:read`, `dashboard:report` e `dashboard:settings`, no formato `recurso:acao` aceito pelo `RolesCatalog`. O guard padrão não registra negação, então as rotas do painel autenticam com JWT e a autorização com log é feita no caso de uso. | Q1, D-1 do plano |
| T-02 | Erros | Usar `BusinessException(mensagem, código, status, campo?)`. Códigos novos em `ERROR_CODES`: `DASHBOARD_ACCESS_DENIED`, `DASHBOARD_DATA_LOAD_FAILED`, `DASHBOARD_FILTER_FAILED`, `DASHBOARD_INVALID_PERIOD`, `DASHBOARD_NO_PRIOR_YEAR_DATA`, `DASHBOARD_COMPARISON_INVALID_SELECTION`, `DASHBOARD_REPORT_PERIOD_REQUIRED`, `DASHBOARD_REPORT_INSUFFICIENT_DATA`, `DASHBOARD_REPORT_FAILED`, `DASHBOARD_RETENTION_WINDOW_INVALID`, `DASHBOARD_SETTINGS_CONFLICT`. | Q4 |
| T-03 | Stack | NestJS 11, TypeORM, PostgreSQL 16 em desenvolvimento e produção; SQLite em memória nos testes rápidos. Angular 21 com standalone components, signals, Reactive Forms e Vitest. | Q5 |
| T-04 | Módulos existentes | O backend ainda não tem Evento, Ingresso, Espectador e Dependente. O painel consome uma porta de leitura (`DashboardDataPort`) e usa um adapter de dados de demonstração determinístico até esses módulos existirem. O adapter SQL entra depois, sem mudar domínio, casos de uso ou contratos. | Q2, Q3 |
| T-05 | Categorias | Reutilizar a entidade `Categoria` existente. O evento terá `categoriaId`; o painel lê o nome da categoria. | Q3 |
| T-06 | Leitura consistente | Cada requisição de leitura usa um único snapshot. No adapter SQL, uma transação somente leitura com isolamento `REPEATABLE READ`. No adapter de demonstração, os dados são imutáveis durante a requisição. | RN-23 |
| T-07 | Contratos | Enums, DTOs e códigos de erro são aditivos em `@repo/utils`. Nenhum contrato existente muda. | ADR-002 |
| T-08 | Migrações | Criar `retention_settings` (linha única com versão) e `dashboard_access_log` (append-only, índices por data e usuário). Não criar tabelas de evento, ingresso ou espectador nesta entrega. | Q2 |
| T-09 | Frontend | Feature `dashboard` com store de signals, rotas filhas para visão, detalhe, filtros e relatório. Gráficos em SVG e CSS, sem biblioteca nova. | Q18, plano de protótipos |
| T-10 | Cores | Pesquisa de identidade registrada em `docs/paleta-e-identidade.md`: UEG `#1D2362`, SECULT `#117871`. Manter a paleta provisória centralizada em tokens até a decisão entre SECULT liderar ou co-brand UEG; nenhuma cor hexadecimal fora do arquivo de tema. | Q18 |

## 3. Matriz de rastreabilidade

| Requisito | Regra | Fluxo principal ou alternativo | Cenário |
| --- | --- | --- | --- |
| RF003.01 painel gráfico | D-06, D-17, T-09 | UC003.1 passos 3 e 4; FA7 | UC003.1 |
| RF003.02 ocupação | D-04, D-05, D-08 | UC003.1 FA1, FA2, FA6; UC003.2 passos 6 e 9 | UC003.1 e UC003.2 |
| RF003.03 perfil demográfico | D-07, D-08, D-09, D-13 | UC003.1 FA3; UC003.2 passo 6 | UC003.1 e UC003.2 |
| RF003.04 acessibilidade | D-07, D-09, D-13 | UC003.1 FA4; UC003.2 FA4 | UC003.1 e UC003.2 |
| RF003.05 retenção | D-10, D-11, D-07 | UC003.1 FA5 e FA9 | UC003.1 |
| RF003.06 filtrar e comparar | D-12, D-18, D-19 | UC003.2 inteiro | UC003.2 |
| RF003.07 relatório | D-14, D-15, D-09 | UC003.3 inteiro | UC003.3 |
| RF003.08 acesso | D-01, D-28, T-01 | UC003.1 E1; UC003.2 E5; UC003.3 E4 | Todos |
| RF003.09 atualizar | D-03, D-16 | UC003.1 FA8 | UC003.1 |

## 4. Aplicação das lacunas e correções

| Item | Situação | Onde foi aplicado |
| --- | --- | --- |
| L1 janela de retenção | resolvido por D-11 e FA9 do UC003.1 | CU03, spec, protótipo 02 |
| L2 estado inicial | resolvido por D-06, com período padrão configurável | CU03, spec, `DashboardSettings` |
| L3 eventos futuros e cancelados | resolvido por D-05 | CU03, spec |
| L4 unidade de contagem | resolvido por D-07 | CU03, spec |
| L5 grupos pequenos | resolvido por D-09 | CU03, spec |
| L6 data de referência da idade | resolvido por D-08 | CU03, spec |
| L7 carregamento e desempenho | resolvido por D-16 e D-03 | CU03, spec |
| L8 regras da comparação | resolvido por D-12 | CU03, UC003.2 |
| L9 domínios e dados faltantes | resolvido por D-13 | CU03, spec |
| L10 exportar ou imprimir | fora da v1 por D-15; decisão da cliente na seção 5 | CU03, spec |
| L11 acessibilidade do painel | resolvido por D-17 | CU03, spec, plano de protótipos |
| L12 relatório em andamento | resolvido por D-15 | CU03, UC003.3 |
| L13 ordenação e paginação | resolvido por D-18 | CU03, UC003.2 |
| C1 fórmula de ocupação | corrigido por D-04 | CU03 UC003.1 R5, RF003.02 |
| C2 RF003.09 | corrigido por D-03 | CU03 introdução e R10, RF003 |
| C3 retenção | corrigido por D-10 | CU03 UC003.1 R8 |
| C4 exceções que encerram | corrigido por D-02 | CU03 E2, E3, E4; UC003.2 E1 a E4; UC003.3 E1 a E3 |
| C5 acesso negado | corrigido por D-01 e D-28 | CU03 RT-01 |
| C6 ativação do UC003.2 | corrigido por D-21 | CU03 UC003.2 |
| C7 filtros e gráficos | corrigido por D-19 | CU03 UC003.2 R7 |
| C8 detalhe do evento | corrigido por D-20 | CU03 UC003.1 R11 e FA6; UC003.2 FA7 |
| C9 parâmetros do relatório | corrigido por D-14 | CU03 UC003.3 |
| C10 comparação duplicada | corrigido por D-22 | CU03 UC003.2 FA9 |
| C11 rastreabilidade | corrigido por D-23 | seção 3 deste documento e CU03 |
| C12 terminologia | corrigido por D-24 | CU03 e RF003 |
| C13 prioridade do RF003 | resolvido por D-25 | RF003 introdução |
| C14 seções ausentes | corrigido por D-26 | CU03 seções 4 a 6 |
| C15 versão e texto | corrigido por D-27 | CU03 e RF003 |

## 5. Decisões confirmadas com a cliente

As cinco decisões abaixo foram confirmadas em 05/12/2026. Nenhuma delas bloqueia o início da implementação.

| # | Pergunta | Decisão confirmada | Se mudar |
| --- | --- | --- | --- |
| Q1 | Período padrão do painel | 6 meses, configurável globalmente para 1, 2, 6 ou 12 meses | Alterar a configuração `defaultPeriodPreset`; o teste de estado inicial usa o valor configurado |
| Q2 | Limite mínimo de pessoas por recorte | 5 | Alterar `MIN_GROUP_SIZE` |
| Q3 | Eventos futuros e cancelados entram nas médias | Futuros parciais fora; cancelados fora | Alterar a regra de elegibilidade no domínio |
| Q4 | Janela de retenção global ou por usuário | Global | Criar configuração por usuário e migração |
| Q5 | Relatório precisa de exportação em PDF | Fora da v1 | Adicionar adapter de PDF e rota de download |

As demais decisões são técnicas ou decorrem dos requisitos e não precisam de nova confirmação.

A paleta de cores da UEG continua provisória. Ela não é uma pendência de negócio: o desenvolvimento usa os tokens atuais e a troca pelos valores oficiais fica localizada no arquivo de tema.

## 6. Observação de implementação

O repositório ainda não tem os módulos de Evento, Ingresso, Espectador e Dependente. Para o painel funcionar de ponta a ponta nesta entrega, o adapter de demonstração fornece um conjunto determinístico de eventos, ingressos e público. Ele é substituível pela porta `DashboardDataPort`. A UI, as regras, os contratos, os logs e os testes não dependem do adapter.

Quando os módulos forem implementados, a troca do adapter não altera nenhuma regra deste documento. O único requisito é que a porta entregue fatos já agregáveis, sem nome, CPF, e-mail ou data de nascimento.

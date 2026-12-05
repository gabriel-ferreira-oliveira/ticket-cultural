# CU03 Painel de Indicadores · lacunas, correções e decisões de design

> **Status em 05/12/2026:** itens L1 a L13 e C1 a C15 resolvidos. As decisões, a rastreabilidade e os padrões adotados estão em [`cu03-decisoes.md`](./cu03-decisoes.md). Este documento fica preservado como análise original.

Análise feita durante o desenho do protótipo UC003 · 29/11/2026 · Base: CU03 v1.1 e RF003 (Especificação de Requisitos v1.2)

## Como ler

Cada item traz o **problema** e a **sugestão** já redigida para colar no caso de uso. Prioridade **Alta** significa que a tela ou a regra não pode ser fechada sem a decisão; **Média** afeta a qualidade ou a rastreabilidade; **Baixa** é ajuste de texto. Valores marcados com (confirmar) são propostas minhas, não decisões da cliente.

## 1. Casos não documentados (lacunas)

**L1 · Alta · Janela de retenção configurável não tem fluxo.** Problema: o RF003.05 diz que o Administrador configura a janela (padrão 12 meses, em dias, meses ou anos), mas o CU03 não tem campo, fluxo nem exceção para isso. Sugestão: criar o Fluxo Alternativo 9 no UC003.1, a partir do passo 5: 9.1 Ator informa o valor e a unidade (dias, meses ou anos). 9.2 Sistema valida o valor e recalcula a retenção. 9.3 Retorna ao passo 5. Criar a exceção "Janela inválida: Informe um número inteiro maior que zero" e a regra "A janela padrão é de 12 meses e vale para o painel e para os relatórios" (confirmar se é global ou por usuário).

**L2 · Alta · Estado inicial do painel indefinido.** Problema: o passo 4 não diz qual período, categoria e visão aparecem ao abrir. Sugestão: regra "Ao abrir, o painel exibe os últimos seis meses, todas as categorias e a visão Ocupação" (confirmar o período padrão).

**L3 · Alta · Quais eventos entram nos cálculos.** Problema: não há regra para eventos futuros, em andamento ou cancelados. O próprio protótipo do Manter Assento mostra um evento futuro (16/12) com 32,5% de ocupação, que puxaria a média para baixo. Sugestão: regra "Eventos cancelados não entram. Eventos futuros aparecem como ocupação parcial e não entram nas médias do período" (confirmar).

**L4 · Alta · Unidade de contagem.** Problema: perfil, acessibilidade e retenção não dizem se contam ingressos ou pessoas distintas. A retenção só faz sentido por pessoa. Sugestão: regra "Perfil, acessibilidade e retenção contam pessoas distintas; uma pessoa que foi a dois eventos conta uma vez no total do período".

**L5 · Alta · Grupos pequenos podem identificar pessoas.** Problema: deficiência é dado de saúde (sensível na LGPD) e há dependentes de 0 a 12 anos. Filtrar um evento pequeno por tipo de deficiência e CEP pode apontar uma pessoa, o que contradiz a regra de anonimização (R7). Sugestão: regra "Quando um recorte tiver menos de 5 pessoas, o sistema exibe 'menos de 5' e não detalha por bairro, CEP ou tipo de deficiência" (confirmar o limite com o encarregado de dados).

**L6 · Alta · Data de referência da idade.** Problema: a faixa etária vem da data de nascimento (R6), mas não se sabe se a idade é na data do evento ou de hoje. Muda a faixa de quem faz aniversário entre a compra e o evento. Sugestão: "A idade é calculada na data do evento".

**L7 · Média · Carregamento e desempenho.** Problema: o cálculo é sob demanda (RF003.09), mas não há estado de carregamento nem tempo máximo. Sugestão: no passo 3, "Sistema exibe indicador de carregamento enquanto consolida os dados", e um requisito não funcional de tempo máximo (definir com a equipe técnica).

**L8 · Média · Regras da comparação.** Problema: não há limite de itens nem forma de escolher categorias e períodos, pois a lista só mostra eventos. Sugestão: "A comparação aceita de 2 a 5 itens. A seleção é feita por tipo (Eventos, Categorias ou Períodos), e não se misturam tipos".

**L9 · Média · Listas de domínio e dados faltantes.** Problema: categorias de evento e tipos de deficiência ("entre outras") não estão listados, e não se diz o que fazer com cadastros sem data de nascimento ou CEP. Sugestão: tabela de domínio no CU e no DER, e a regra "Registros sem o dado aparecem como Não informado e não são descartados em silêncio".

**L10 · Média · Exportar ou imprimir.** Problema: o relatório só é "exibido em tela" (passo 8 do UC003.3). A diretoria costuma precisar levar o documento para reuniões. Sugestão: perguntar à cliente. Se sim, criar o Fluxo Alternativo "Exportar relatório em PDF" com registro em log.

**L11 · Média · Acessibilidade do próprio painel.** Problema: o painel serve para decidir sobre acessibilidade, mas não exige que ele seja acessível. Sugestão: requisito não funcional "Todo gráfico tem alternativa em tabela, contraste mínimo 4,5:1, navegação por teclado e não depende só de cor (WCAG 2.1 AA)".

**L12 · Média · Geração do relatório em andamento.** Problema: o Cancelar só existe antes de gerar (FA6). Não há estado de espera, tempo limite nem cancelamento durante a geração. Sugestão: passo 6.1 "Sistema exibe indicador de progresso" e exceção de tempo esgotado com a mesma mensagem de falha da E3.

**L13 · Baixa · Ordenação e paginação da lista.** Problema: o sentido da ordenação, a ordem padrão e a paginação não estão definidos. Sugestão: "Padrão: data decrescente. Clicar de novo no critério inverte o sentido. A lista pagina de 20 em 20".

## 2. Correções na documentação existente

**C1 · Alta · Fórmula de ocupação diverge do RF e do Manter Assento.** Problema: o R5 do UC003.1 usa "assentos ocupados ÷ capacidade total", mas o RF003.02 conta só ingressos válidos, desconta assentos bloqueados e mostra emitidos separado de válidos. O N5 do Manter Assento já aplica isso (388 de capacidade, 126 ocupados). Sugestão: reescrever o R5: "Taxa de ocupação = ingressos válidos ÷ (capacidade total − assentos bloqueados para o evento). Ingressos cancelados não contam. A quantidade de ingressos emitidos é exibida separadamente da de válidos".

**C2 · Alta · RF003.09 não está no CU.** Problema: a introdução e o front matter dizem "RF003.01 a RF003.08", mas o FA8 do UC003.1 (Atualizar) implementa o RF003.09. Sugestão: trocar para "RF003.01 a RF003.09" e acrescentar o R10: "Os indicadores são calculados ao abrir o painel e ao acionar Atualizar. Trocar o tipo de gráfico não dispara novo cálculo".

**C3 · Alta · Duas definições de retenção.** Problema: o R8 diz "participaram de mais de um evento", sem prazo, e o RF003.05 diz "retornaram em até 12 meses". Sugestão: "Taxa de retenção = pessoas cadastradas que participaram de mais de um evento dentro da janela de retenção ÷ pessoas cadastradas que participaram de ao menos um evento".

**C4 · Alta · Exceções que encerram o caso de uso perdem o trabalho do usuário.** Problema: UC003.1 E4 (sem ano anterior), UC003.2 E1, E2 e E3 (período inválido, nenhum evento, seleção insuficiente) e UC003.3 E1 terminam com "encerra o caso de uso". O Manter Assento faz o contrário: mantém o formulário aberto para correção (frames 10 e N9). Sugestão: trocar por "Sistema mantém os valores informados e retorna ao passo 3" (UC003.2 E1 e E2), "passo 7" (UC003.2 E3), "passo 5 do fluxo principal" (UC003.1 E4) e "passo 4" (UC003.3 E1).

**C5 · Média · Acesso negado mistura três situações e se repete.** Problema: não autenticado, sessão expirada e perfil Funcionário recebem a mesma mensagem, e o texto aparece em três exceções com numerações diferentes (UC003.1 E1, UC003.2 E5, UC003.3 E4). O Manter Assento separa "Acesso negado" de "Sessão expirada" (frame N8). Sugestão: criar uma regra transversal RT-01: Funcionário não vê o item de menu (RF003.08); acesso direto por endereço mostra "Você não possui permissão para acessar o painel de indicadores"; sessão expirada mostra "Sua sessão expirou. Entre novamente para continuar" com o botão Ir para o login. Os três cenários passam a citar a RT-01.

**C6 · Média · Ativação do UC003.2 contradiz o fluxo.** Problema: a ativação diz "clicar no botão Filtros", mas o passo 2 já exibe a área de filtros. Sugestão: ativação "Acessar o menu Painel de Indicadores", ou incluir o passo "Ator clica em Filtros" se a área for recolhível.

**C7 · Média · Filtros e gráficos.** Problema: a pós-condição do UC003.2 diz que "os gráficos refletem os filtros", mas o passo 6 só lista eventos, e o UC003.3 FA4 depende dos filtros do painel. Sugestão: regra "Os filtros aplicados valem para gráficos, lista, comparação e relatório, e são mantidos ao navegar entre as visões".

**C8 · Média · Detalhe do evento descrito de duas formas.** Problema: UC003.1 FA6 mostra ocupação e faixa etária; UC003.2 FA7 mostra ocupação, perfil e acessibilidade. Sugestão: uma só definição em regra: "O detalhe mostra capacidade, bloqueados, ingressos emitidos e válidos, taxa de ocupação, faixa etária predominante e pessoas com deficiência atendidas".

**C9 · Média · Parâmetros do UC003.3 ambíguos.** Problema: o R2 diz que o período é obrigatório, mas o FA3 compara dois períodos. O campo "Eventos ou Categoria" mistura dois tipos de dado. A E1 não tem texto literal. Sugestão: campos Período*, Categoria, Evento e Comparar com outro período. Textos: "Informe o período do relatório" e "A data inicial não pode ser posterior à data final".

**C10 · Média · Duplicidade entre UC003.1 FA2 e UC003.2 FA9.** Problema: os dois comparam um mês com o mesmo mês do ano anterior. Sugestão: manter só um, e fazer o outro referenciá-lo.

**C11 · Média · Rastreabilidade.** Problema: RF003.03, 04, 05 e 09 não têm regra marcada, e a E4 do UC003.1 não indica o passo. Sugestão: incluir no CU uma tabela RF003.xx × regra × fluxo, e marcar o passo da E4 como "FA2, passo 2.2".

**C12 · Média · Terminologia.** Problema: o texto alterna entre cliente, espectador, público e titular. O Termo de Abertura fala em "Secretaria de Cultura e Turismo" e o CU em "Secretaria Municipal de Cultura". O CU diz "espaços para cadeirantes" e o Manter Assento, "Espaço para cadeirante". Sugestão: glossário único e revisão do texto com esses termos.

**C13 · Média · Prioridade do RF003.** Problema: o texto geral diz "classificação é Média", mas seis dos nove subitens são Alta. Sugestão: rever a classificação do requisito ou explicar por que subitens Alta compõem um requisito Média.

**C14 · Média · Seções ausentes.** Problema: Tela, Funcionalidade dos botões, Fluxo de Navegação e Diagrama de Atividades constam no sumário, mas não vieram. Sugestão: usar as telas deste protótipo como base da seção Tela e derivar os botões dos fluxos (Aplicar filtros, Limpar filtros, Comparar, Atualizar, Gerar relatório, Voltar).

**C15 · Baixa · Texto.** Problema: a nota do cabeçalho diz v1.0 de 06/11/2026, mas o front matter diz v1.1 de 23/11/2026. Faltam aspas de fechamento em UC003.2 FA8.1, faltam pontos finais em vários passos, e só o UC003.3 tem a seção Referências. Sugestão: alinhar a versão e padronizar pontuação e referências nos três cenários.

## 3. Decisões de design (o que mudei em relação ao Manter Assento)

**D1 · Sem coluna lateral; indicadores-resumo no topo.** No Manter Assento, a lateral mostrava o resumo da seleção de assentos. Aqui não existe seleção, então a lateral só tiraria largura dos gráficos. Os quatro números principais (ocupação, ingressos válidos, retenção, pessoas com deficiência) ficam no topo porque o RF003.07 pretende que a diretoria não precise interpretar todos os gráficos.

**D2 · Período em botões, com os mesmos valores do RF003.02.** Um mês, dois meses, seis meses, um ano e Personalizado ficam visíveis. Reconhecer opções custa menos que abrir uma lista e lembrar o que havia nela, e economiza um clique no uso mais frequente.

**D3 · "Atualizado em" ao lado do botão Atualizar.** Como os dados só são recalculados ao abrir ou atualizar (RF003.09), o Administrador precisa saber a idade do que está vendo antes de tomar uma decisão.

**D4 · Ano anterior como linha tracejada no mesmo gráfico.** Comparar dois meses no mesmo eixo é mais legível do que trocar de gráfico. Quando não houver dados (UC003.1 E4), o recomendável é desabilitar a opção com dica, em vez de abrir erro.

**D5 · Comparação por abas Eventos, Categorias e Períodos.** Isso impede por construção a seleção de tipos diferentes (UC003.2 E3). Prevenir o erro é melhor do que explicá-lo depois. A mensagem continua valendo para menos de dois itens.

**D6 · Detalhe do evento com barra de ocupação e emitidos separados de válidos.** Segue o padrão do N5 do Manter Assento, que o Administrador já conhece, e deixa visível a diferença que o RF003.02 exige.

**D7 · Exceções com ação.** Cada mensagem do frame 06 traz o botão que resolve o problema (Tentar novamente, Corrigir, Limpar filtros, Ir para o login), conforme C4 e C5.

## 4. Paleta de cores (UEG)

Não consegui abrir o PDF oficial do manual da marca (Resolução CsU n. 789, de 14/12/2016), então **não tenho os códigos exatos**. As fontes que consegui ler descrevem a marca com azul noturno e branco, e propostas de identidade citam o verde ligado ao estado de Goiás. Usei: azul noturno #0B2F6B (cabeçalho e botões), azul #2563C9 (gráficos), verde #1E7A3C (acessibilidade) e fundo #EEF2F8. **Ação necessária:** conferir esses valores com o manual oficial e trocá-los. Estão concentrados no CSS do protótipo, então a troca é rápida.

## 5. Perguntas para a cliente

1. Qual o período padrão do painel e o limite mínimo de pessoas por recorte?
2. Eventos futuros e cancelados entram nas médias?
3. A janela de retenção é global ou por usuário?
4. O relatório precisa ser exportado em PDF?
5. Qual o tempo máximo aceitável para calcular os indicadores?

# Painel de Indicadores (CU03 / RF003) · pacote de documentos e protótipos

Atualizado em 05/12/2026. As pendências L1 a L13 e C1 a C15 foram resolvidas. A implementação pode começar pela ordem do plano técnico.

## Conteúdo

| Caminho | O que é |
| --- | --- |
| `specs/painel-indicadores.md` | Especificação de negócio revisada (atores, modelagem, regras, casos de uso, erros, critérios de aceitação, questões em aberto) |
| `specs/plan/painel-indicadores-plan.md` | Plano técnico revisado para o repositório real (fases, arquivos, testes, gates) |
| `specs/plan/painel-indicadores-prototipos-plan.md` | Plano de implementação das telas (componentes, estados, tokens, acessibilidade) |
| `docs/cu03-lacunas-e-correcoes.md` | Análise original das lacunas e correções, preservada para histórico |
| `docs/cu03-decisoes.md` | Decisões, rastreabilidade e respostas adotadas para fechar as lacunas |
| `prototipos/*.dc.html` | As 6 telas do protótipo (abrem direto no navegador) |
| `prototipos/previews/*.png` | Imagem de cada tela em 1280 px |
| `prototipos/canvas.json` | Posição das telas no canvas de design |

## Telas

01 Painel · 02 Perfil, acessibilidade e retenção · 03 Detalhe do evento · 04 Filtrar e comparar · 05 Gerar relatório · 06 Exceções.

## Decisões que fecharam as pendências

- O período padrão de abertura é configurável, com valor inicial de 6 meses.
- Ocupação usa ingressos válidos divididos pela capacidade líquida, com emitidos e válidos separados.
- Eventos futuros aparecem como parciais e ficam fora de médias, tendência e retenção; cancelados não entram.
- Perfil, acessibilidade e retenção contam pessoas distintas, com idade na data do evento.
- Grupos de 1 a 4 pessoas aparecem como “menos de 5”.
- A janela de retenção é global, padrão de 12 meses, configurável entre 1 dia e 10 anos.
- A comparação aceita de 2 a 5 itens do mesmo tipo.
- Exceções mantêm os filtros e os valores, com ação para corrigir.
- O relatório é determinístico na v1, sem IA externa, e PDF fica fora do escopo.
- O painel atende WCAG 2.1 AA.
- O backend ainda não tem Evento, Ingresso e Público; a porta de leitura usa um adapter de demonstração até esses módulos existirem (ADR-012).

## Pendente de confirmação da cliente

As perguntas Q1 a Q5 de `docs/cu03-decisoes.md` continuam abertas, mas cada uma tem padrão adotado e impacto localizado. Cores oficiais da UEG também dependem do manual da marca.

## Observação

O documento `pendencias_manterpainel` não foi recebido. Se ele chegar, deve ser comparado com `docs/cu03-decisoes.md` antes de qualquer implementação.

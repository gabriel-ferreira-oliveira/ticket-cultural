# Painel de Indicadores (CU03 / RF003) · pacote de documentos e protótipos

Atualizado em 06/12/2026. As pendências L1 a L13 e C1 a C15 foram resolvidas. Backend e frontend do CU03 foram implementados e validados.

## Conteúdo

| Caminho | O que é |
| --- | --- |
| `specs/painel-indicadores.md` | Especificação de negócio revisada (atores, modelagem, regras, casos de uso, erros, critérios de aceitação, decisões confirmadas) |
| `specs/plan/painel-indicadores-plan.md` | Plano técnico revisado para o repositório real (fases, arquivos, testes, gates) |
| `specs/plan/painel-indicadores-prototipos-plan.md` | Plano de implementação das telas (componentes, estados, tokens, acessibilidade) |
| `docs/cu03-lacunas-e-correcoes.md` | Análise original das lacunas e correções, preservada para histórico |
| `docs/cu03-decisoes.md` | Decisões, rastreabilidade e respostas adotadas para fechar as lacunas |
| `docs/paleta-e-identidade.md` | Pesquisa de cores oficiais (UEG e SECULT), proposta de paleta e decisão pendente de identidade |
| `prototipos/*.dc.html` | As 6 telas do protótipo (abrem direto no navegador) |
| `prototipos/previews/*.png` | Imagem de cada tela em 1280 px |
| `prototipos/canvas.json` | Posição das telas no canvas de design |

## Telas

01 Painel · 02 Perfil, acessibilidade e retenção · 03 Detalhe do evento · 04 Filtrar e comparar · 05 Gerar relatório · 06 Exceções.

## Implementação

- Backend em `apps/backend/src/dashboard/`: domínio, casos de uso, portas, HTTP, configurações, log de acesso, migrações SQLite/PostgreSQL e adapter de demonstração.
- Frontend em `apps/frontend/src/app/pages/painel-indicadores/`: painel, perfil, acessibilidade, retenção, detalhe, filtros, comparação, relatório, configurações e estados de erro.
- Backend: 511 testes passando, typecheck, lint e build verdes.
- Frontend: 169 testes passando, typecheck e build verdes.
- Lighthouse no painel: acessibilidade 1,0, boas práticas 1,0 e SEO 1,0, sem falhas.
- Correções da auditoria de 06/12/2026 aplicadas: redirect com roles, consistência 139/161 e 14/15, lista recente com “ver todos”, contraste, foco do diálogo, landmarks, relatório sem evento parcial, filtros com sugestões, supressão explicada, rotas sob demanda e tipografia.
- Validação manual no navegador feita com Administrador.
- Pendências conhecidas: validação manual com Funcionário, e2e autenticado completo, decisão de identidade visual (SECULT lidera ou co-brand UEG; ver `docs/paleta-e-identidade.md`) e exportação em PDF fora da v1.

## Decisões que fecharam as pendências

- O período padrão de abertura é configurável, com valor inicial de 6 meses.
- Ocupação usa ingressos válidos divididos pela capacidade líquida, com emitidos e válidos separados.
- Eventos futuros aparecem como parciais e ficam fora dos indicadores agregados (médias, tendência, retenção, perfil e acessibilidade); cancelados não entram.
- Perfil, acessibilidade e retenção contam pessoas distintas, com idade na data do evento.
- Grupos de 1 a 4 pessoas aparecem como “menos de 5”.
- A janela de retenção é global, padrão de 12 meses, configurável entre 1 dia e 10 anos.
- A comparação aceita de 2 a 5 itens do mesmo tipo.
- Exceções mantêm os filtros e os valores, com ação para corrigir.
- O relatório é determinístico na v1, sem IA externa, e PDF fica fora do escopo.
- O painel atende WCAG 2.1 AA.
- O backend ainda não tem Evento, Ingresso e Público; a porta de leitura usa um adapter de demonstração até esses módulos existirem (ADR-012).

## Decisões confirmadas

As perguntas Q1 a Q5 de `docs/cu03-decisoes.md` foram confirmadas em 05/12/2026. Não há pendência de negócio para iniciar a implementação.

A paleta de cores da UEG permanece provisória e não bloqueia o desenvolvimento. A troca pelos valores oficiais fica centralizada nos tokens do painel.

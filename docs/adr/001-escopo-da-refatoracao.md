# ADR-001: Refatorar apenas o starter existente

## Status

Aceito

## Data

28/11/2026

## Contexto

O repositório `ticket-cultural` contém um starter funcional com autenticação, usuários, perfis e permissões dinâmicas, CRUD genérico, categorias, filmes, mailer, SQLite e frontend Angular. O documento `Projeto de Arquitetura - Ticket Cultural.docx` descreve um produto diferente, com DER próprio, entidades de ingresso, PostgreSQL, perfis estáticos, SSE, ViaCEP, impressão e auditoria.

Misturar os dois escopos introduziria mudanças de contrato, schema e produto no meio de uma refatoração estrutural. Isso tornaria impossível distinguir regressões de refatoração de funcionalidades novas e aumentaria o risco de uma reescrita big-bang.

## Decisão

A refatoração hexagonal cobre **somente o starter existente**:

- autenticação e recuperação de senha;
- usuários e auto-cadastro;
- perfis, funcionalidades, ações e permissões dinâmicas;
- CRUD genérico e seus metadados;
- categorias e filmes;
- mailer;
- banco SQLite, migrations e seed;
- frontend Angular e suas rotas.

O documento do Ticket Cultural é **referência arquitetural apenas**. Padrões como separação de casos de uso, ports e adapters podem informar a refatoração, mas não autorizam implementar o produto Ticket Cultural.

Ficam explicitamente fora de escopo nesta iniciativa:

- DER e entidades do Ticket Cultural;
- PostgreSQL;
- perfis estáticos `1`/`2` ou matriz fixa de permissões;
- SSE, ViaCEP, impressão de ingressos e auditoria;
- novos casos de uso de produto.

## Alternativas consideradas

### Implementar o Ticket Cultural junto com a refatoração

- Prós: aproveitaria a mesma movimentação de arquivos.
- Contras: mistura refatoração e produto, altera contratos e schema, inviabiliza comparação com a baseline.
- Rejeitada: o custo de revisão e o risco de regressão são altos demais.

### Reescrever o starter do zero em Clean Architecture

- Prós: liberdade para desenhar o layout ideal.
- Contras: perde comportamento validado, exige reimplementar autenticação, RBAC e CRUD, e não garante preservação de contrato.
- Rejeitada: contraria a exigência de refatoração incremental.

### Não refatorar

- Prós: nenhum risco imediato.
- Contras: mantém acoplamento entre domínio, HTTP e TypeORM, além dos defeitos de validação já conhecidos.
- Rejeitada: o objetivo é melhorar a estrutura sem mudar o produto.

## Consequências

- O escopo é verificável contra a baseline da Fase 0.
- Nenhuma entidade, rota ou migration do Ticket Cultural será criada.
- O trabalho de produto do Ticket Cultural, se acontecer, será uma iniciativa separada, com seus próprios ADRs.
- A fronteira de escopo fica registrada em `docs/refactor/fase-0-baseline.md`.

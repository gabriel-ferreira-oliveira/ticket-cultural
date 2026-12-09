# ADR-015: Adapter SQL real para o Painel de Indicadores

## Status

Aceito em 09/12/2026. Substitui a [ADR-012](./012-painel-indicadores-fonte-de-dados.md).

## Contexto

Na ADR-012, o Painel de Indicadores (RF003/CU03) foi entregue sobre a porta
`DashboardDataPort` com o `DemoDashboardDataAdapter` determinístico porque os
módulos reais de Evento, Organizador, Emissão de Ingressos e Cadastro de
Espectadores/Dependentes ainda não existiam na `master`.

Com todos esses módulos já integrados na `master`, manter o adapter de
demonstração faz o painel exibir dados fictícios em vez dos dados reais do
PostgreSQL. Além disso, a modelagem real implementada no projeto possui
particularidades que precisam ser mapeadas na borda de infraestrutura sem
alterar o domínio, os casos de uso, os contratos `@repo/utils` nem o frontend:

- A tabela `eventos` relaciona-se com `organizadores` (`id_organizador`) e não
  possui coluna de categoria.
- Um registro de `ingressos` agrupa o titular e seus dependentes, enquanto cada
  assento/pessoa ocupada corresponde a uma linha em `ingressos_assentos`
  (`ingresso_dependente_id` nulo para titular; preenchido via
  `ingressos_dependentes` para dependente).
- `espectador.id_espectador` e `dependente.id_dependente` usam sequências
  inteiras independentes e podem coincidir numericamente.
- O catálogo `tipo_deficiencia` contém rótulos textuais (`Visual`, `Auditiva`,
  `Física`, `Intelectual`, `Múltipla`, `Outra`), enquanto o contrato do painel
  usa `DisabilityType` (`VISUAL`, `AUDITIVA`, `MOBILIDADE_REDUZIDA`, `OUTRA`).

## Decisão

1. Implementar `TypeOrmDashboardDataAdapter` para `DASHBOARD_DATA_PORT` e
   remover `DemoDashboardDataAdapter` (seguindo o mesmo padrão adotado em
   Ingressos e TV na ADR-014).
2. Executar cada `loadSnapshot` em uma única transação PostgreSQL com
   isolamento `REPEATABLE READ` e `SET TRANSACTION READ ONLY` (RN-02 e RN-28),
   garantindo snapshot consistente e zero escrita.
3. Filtrar eventos em `eventos` excluindo registros soft-deleted e com status
   `Cancelado` ou `Desabilitado` (RN-04 e RN-29), validando o intervalo de
   datas pela data local `America/Sao_Paulo` (RN-10).
4. Mapear `categoryId`/`categoryName` a partir de `organizadores`
   (`id_organizador` / `nome`), com fallback `'sem-categoria'` / `'Sem categoria'`,
   preservando API e interface do painel sem alterações.
5. Contabilizar `issuedTickets`, `validTickets` e `seatFacts.occupied` a partir
   de `ingressos_assentos` vinculados a `ingressos` não excluídos, garantindo
   coerência entre ocupação de assentos e presenças (RN-05 e RN-06).
6. Aplicar namespace distinto em `attendeeId`/`personId` (`espectador:<id>` e
   `dependente:<id>`) para evitar colisão entre titulares e dependentes (RN-12),
   herdar `bairro` e `cep` do titular para dependentes (RN-11), tratar cadastros
   soft-deleted como não informados preservando a ocupação (RN-29) e carregar o
   histórico de retenção em todos os eventos elegíveis do banco para as pessoas
   do período (RN-14 e RN-16).
7. Mapear `tipo_deficiencia` para `DisabilityType` (`Visual` → `VISUAL`,
   `Auditiva` → `AUDITIVA`, `Física`/`Cadeirante`/`Mobilidade` →
   `MOBILIDADE_REDUZIDA`, demais ou `possui_deficiencia = true` sem tipo →
   `OUTRA`).

## Alternativas consideradas

- **Manter `DemoDashboardDataAdapter` atrás de flag de ambiente:** rejeitado;
  mantém código morto em divergência com Ingressos e TV, que já removeram seus
  adaptadores demo.
- **Usar categoria fixa `'Sem categoria'` para todos os eventos:** rejeitado;
  inviabiliza o filtro e a comparação por agrupamento mesmo com múltiplos
  organizadores cadastrados.
- **Alterar o contrato `@repo/utils` e o frontend para trocar `categoryId` por
  `organizerId`:** rejeitado nesta entrega para manter o escopo enxuto e
  preservar a compatibilidade prevista na ADR-012.

## Consequências

- O Painel de Indicadores passa a refletir exclusivamente dados reais do
  PostgreSQL em todos os ambientes, sem necessidade de variável
  `DASHBOARD_ALLOW_DEMO_DATA`.
- Nenhum caso de uso de domínio, contrato de `@repo/utils` ou componente do
  frontend precisou ser alterado.
- O mapeamento SQL → fatos de domínio fica isolado em `dashboard-sql-mapper.ts`
  (coberto por testes unitários) e o adapter é coberto por testes unitários e
  teste de integração PostgreSQL (`typeorm-dashboard-data.integration.spec.ts`).
- Caso uma entidade de categoria de evento seja adicionada no futuro à tabela
  `eventos`, basta ajustar o `JOIN` no `TypeOrmDashboardDataAdapter`.

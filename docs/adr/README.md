# Architecture Decision Records

Registro das decisões da refatoração hexagonal do starter.

| ADR | Título | Status |
|---|---|---|
| [ADR-001](./001-escopo-da-refatoracao.md) | Refatorar apenas o starter existente | Aceito |
| [ADR-002](./002-preservacao-de-contratos.md) | Preservar contratos HTTP e comportamento observável | Aceito |
| [ADR-003](./003-layout-hexagonal-incremental.md) | Adotar layout hexagonal incremental dentro do NestJS | Aceito |
| [ADR-004](./004-testes-de-caracterizacao.md) | Usar testes de caracterização como rede de segurança | Aceito |
| [ADR-005](./005-crud-generico-como-adapter.md) | Manter o CRUD genérico como adapter de infraestrutura | Aceito |
| [ADR-006](./006-quality-gates.md) | Quality gates obrigatórios por fase | Aceito |
| [ADR-012](./012-painel-indicadores-fonte-de-dados.md) | Painel de Indicadores sobre porta de leitura com fonte temporária | Aceito |

## Convenções

- Arquivos: `NNN-titulo-em-kebab-case.md`.
- Status possíveis: `Proposto`, `Aceito`, `Substituído por ADR-NNN`, `Descontinuado`.
- ADRs antigos não são apagados; uma mudança de decisão gera um novo ADR que referencia o anterior.
- A baseline e o inventário de rotas ficam em [`docs/refactor/`](../refactor/).

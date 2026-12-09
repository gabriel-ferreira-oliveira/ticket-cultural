# ADR-012: Painel de Indicadores sobre porta de leitura com fonte temporária

## Status

Aceito em 05/12/2026. Substituído pela [ADR-015](./015-painel-indicadores-adapter-sql.md) em 09/12/2026.

## Contexto

O RF003/CU03 depende de dados de Evento, Ingresso, Assento, Espectador e Dependente. O backend atual tem autenticação, CRUD genérico, assentos e categorias, mas ainda não tem os módulos de Evento, Emissão de Ingressos e Cadastro de Público. O módulo de assentos já usa adaptadores fake para Evento e Ingresso, pelo mesmo motivo.

Sem uma decisão, o painel não poderia ser implementado nem demonstrado de ponta a ponta. Também não é aceitável espalhar consultas SQL a tabelas inexistentes ou duplicar o futuro modelo de Eventos dentro do painel.

## Decisão

1. O painel consome uma porta de leitura, `DashboardDataPort`, que devolve fatos mínimos de eventos, presenças e histórico de retenção.
2. O domínio do painel não conhece banco, NestJS, TypeORM nem a origem dos dados.
3. Até os módulos de Evento, Ingresso e Público existirem, a composition root usa um adapter de demonstração determinístico. Ele não grava dados e não substitui os módulos ausentes.
4. Quando os módulos existirem, um adapter SQL implementa a mesma porta em uma transação somente leitura `REPEATABLE READ`. Nenhum caso de uso, contrato ou componente de UI muda.
5. A troca do adapter é registrada em ADR e coberta por testes de integração. O adapter de demonstração não deve ser usado em produção sem uma variável de ambiente explícita.

## Alternativas consideradas

- **Criar tabelas de Evento, Ingresso, Espectador e Dependente dentro do painel:** rejeitado. Duplicaria o modelo dos outros casos de uso e criaria conflito quando os módulos reais forem implementados.
- **Consultar tabelas inexistentes e deixar o painel quebrado:** rejeitado. Impede testes, demonstração e evolução da UI.
- **Adiar o painel até Eventos e Emissão existirem:** rejeitado. O CU03 é uma entrega própria e pode ser validado com dados de demonstração.

## Consequências

- O painel pode ser desenvolvido, testado e demonstrado agora.
- Os números exibidos no ambiente de demonstração são ilustrativos e precisam ser identificados como tal.
- O adapter SQL futuro precisa respeitar as regras RN-04 a RN-17 da especificação.
- A porta não devolve nome, CPF, e-mail, telefone ou data de nascimento. A idade é calculada no adapter, na data do evento.
- A decisão não altera o escopo funcional de Evento, Ingresso ou Público, que continuam com seus responsáveis.

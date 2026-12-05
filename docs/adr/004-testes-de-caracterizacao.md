# ADR-004: Usar testes de caracterização como rede de segurança

## Status

Aceito

## Data

28/11/2026

## Contexto

A baseline possui 392 testes passando, mas os testes de autenticação e de CRUD adicionam `ValidationPipe` manualmente. Com isso, eles não reproduzem o comportamento real de `main.ts`, que não registra o pipe global. Os defeitos de entrada inválida que retornam `500` em produção ficam mascarados.

Antes de mover código, é necessário capturar o comportamento observável atual — inclusive os defeitos — para que a refatoração possa ser comparada com o estado anterior.

## Decisão

Manter testes de caracterização no nível HTTP que:

- sobem o `AppModule` real;
- **não** adicionam `ValidationPipe` global;
- usam um SQLite temporário por suíte;
- verificam rotas, status, códigos de erro e payloads;
- registram explicitamente os defeitos atuais com a marcação `bug atual`.

O arquivo inicial é `apps/backend/src/auth/auth-characterization.integration.spec.ts`. Na Fase 1, os casos marcados como bug passam a esperar `400`, junto com a correção. Novos contratos críticos podem ganhar caracterização semelhante durante as fases seguintes.

Testes de caracterização não substituem testes unitários de domínio; eles protegem a borda enquanto o interior é refatorado.

## Alternativas consideradas

### Corrigir os bugs antes de caracterizar

- Prós: evita congelar comportamento indesejado.
- Contras: perde-se a prova de que a correção alterou apenas o caso previsto.
- Rejeitada: a baseline deve registrar o estado real, inclusive os defeitos.

### Confiar nos testes de integração existentes

- Prós: menos testes novos.
- Contras: eles mascaram a ausência do pipe global e não representam produção.
- Rejeitada: a discrepância foi confirmada na Fase 0.

### Usar snapshots de resposta

- Prós: detecta qualquer mudança de payload.
- Contras: snapshots são frágeis a campos voláteis como `timestamp` e dificultam revisar intenção.
- Rejeitada: asserções explícitas comunicam melhor o contrato.

## Consequências

- A suíte temporariamente afirma que alguns casos retornam `500`; isso é intencional e deve ser corrigido na Fase 1.
- Testes de integração ficam mais lentos que testes unitários, mas cobrem a borda real.
- Qualquer regressão de contrato durante a refatoração aparece cedo.
- A suíte precisa ser mantida atualizada quando um contrato for alterado por decisão explícita.

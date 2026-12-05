# ADR-002: Preservar contratos HTTP e comportamento observável

## Status

Aceito

## Data

28/11/2026

## Contexto

O frontend Angular, os testes de integração e consumidores externos dependem das rotas, status codes, payloads e formato de erro atuais. A baseline revelou particularidades que não podem ser “corrigidas” silenciosamente durante a refatoração, como `POST /auth/login` responder `201` embora o Swagger declare `200`.

A refatoração estrutural precisa ser distinguível de mudanças de comportamento. Sem um contrato congelado, qualquer alteração de status ou payload pode ser confundida com regressão.

## Decisão

Os contratos públicos existentes são congelados em `docs/refactor/inventario-rotas.md` e protegidos por testes de caracterização. A refatoração deve preservar:

- nomes, métodos e paths das rotas;
- status codes de sucesso, incluindo `201` em login, cadastro, recuperação e reset;
- formato `ApiErrorResponse` com `statusCode`, `error`, `message`, `path` e `timestamp`;
- payload de login (`access_token`) e de `GET /auth/me/roles` (`roles`);
- paginação, metadados, filtros, soft delete, `version` e `ultimoUsuarioId` do CRUD;
- schema SQLite e migrations existentes;
- RBAC dinâmico, sem perfil fixo no JWT.

Correções de defeitos só são permitidas quando explicitamente planejadas e cobertas por teste. Na Fase 1, os `500` de entrada inválida passam para `400`, conforme registrado na baseline. Nenhuma outra mudança de contrato é autorizada sem um novo ADR.

## Alternativas consideradas

### Redesenhar a API durante a refatoração

- Prós: eliminaria inconsistências como o `201` do login.
- Contras: quebraria o frontend e os testes, misturando refatoração com evolução de contrato.
- Rejeitada: o objetivo é preservar comportamento.

### Criar uma API v2

- Prós: permitiria corrigir contratos sem quebrar consumidores.
- Contras: adiciona manutenção duplicada e foge do escopo da refatoração.
- Rejeitada: não há demanda de produto para uma v2.

### Confiar apenas nos testes existentes

- Prós: menor esforço inicial.
- Contras: os testes atuais adicionam `ValidationPipe` manualmente e não reproduzem a produção.
- Rejeitada: a baseline mostrou que essa confiança é injustificada.

## Consequências

- O frontend continua funcionando sem alterações de contrato.
- Defeitos conhecidos permanecem visíveis e documentados até a fase que os corrige.
- Toda mudança de contrato futura exige ADR, teste e atualização do inventário.
- O `201` do login é tratado como contrato real, não como bug de refatoração.

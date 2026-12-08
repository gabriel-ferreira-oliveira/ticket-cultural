# ADR-003: Adotar layout hexagonal incremental dentro do NestJS

## Status

Aceito

## Data

28/11/2026

## Contexto

O backend atual organiza o código por módulos NestJS, mas mistura regra de negócio, acesso a dados e detalhes HTTP no mesmo arquivo ou na mesma camada. Exemplos: `AuthController` chama `bcrypt`, `UsersService` estende um CRUD acoplado ao TypeORM e o CRUD genérico concentra controller, service e persistência.

Uma reescrita completa em Clean Architecture ou em pacotes separados exigiria mover todo o código de uma vez, com alto risco de regressão. Ao mesmo tempo, manter o layout atual impede testar regras sem subir HTTP e TypeORM.

## Decisão

Introduzir um layout hexagonal **incremental**, mantendo NestJS, TypeORM e a estrutura de módulos existente. Cada módulo migrado passa a separar, quando houver regra relevante:

```text
src/<modulo>/
  domain/          # entidades e regras puras, sem Nest, TypeORM ou Express
  application/     # casos de uso e ports (interfaces)
  infrastructure/  # adapters HTTP, persistência, mailer
  <modulo>.module.ts
```

Regras de dependência:

- `domain` não importa NestJS, TypeORM, Express nem DTOs HTTP.
- `application` depende de `domain` e de ports; não depende de adapters concretos.
- `infrastructure` implementa ports e pode depender de frameworks.
- O módulo NestJS atua como composition root, ligando casos de uso a adapters.
- DTOs de entrada continuam na borda HTTP; não vazam para o domínio.

A migração ocorre **um caso de uso por vez**, começando pelo login (Fase 3). Código ainda não migrado permanece funcionando no layout atual. Não serão criados pacotes novos nem um framework interno; o objetivo é isolamento de dependências, não cerimônia arquitetural.

## Alternativas consideradas

### Manter o layout em camadas atual

- Prós: nenhum esforço de migração.
- Contras: mantém regras de negócio presas a HTTP e TypeORM, dificultando testes e substituições.
- Rejeitada: não atende ao objetivo da refatoração.

### Reescrita big-bang em Clean Architecture

- Prós: layout final uniforme de imediato.
- Contras: alto risco, revisão inviável e perda da comparação incremental com a baseline.
- Rejeitada: contraria a estratégia de migração segura.

### Separar tudo em pacotes do monorepo

- Prós: fronteiras físicas fortes.
- Contras: adiciona complexidade de build e imports sem necessidade atual.
- Rejeitada: o monorepo já tem packages compartilhados; a separação pode ser feita por diretórios dentro do backend.

## Consequências

- Conviverão, temporariamente, código legado e código hexagonal no mesmo backend.
- Cada caso de uso migrado terá testes de domínio e de aplicação sem HTTP.
- O número de arquivos aumenta, mas as dependências ficam explícitas.
- A arquitetura final é alcançada por fases, não por uma reescrita única.

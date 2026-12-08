# ADR-005: Manter o CRUD genérico como adapter de infraestrutura

## Status

Aceito

## Data

28/11/2026

## Contexto

O CRUD genérico em `apps/backend/src/common/crud` é um mini-framework acoplado a NestJS, TypeORM, DTOs e Swagger. Ele atende `users`, `perfis`, `categorias` e `filmes`, com paginação, filtros, metadados, soft delete, versionamento otimista e mascaramento de dados sensíveis.

Tentar transformar esse CRUD em domínio puro exigiria reescrever quatro recursos e reproduzir contratos já validados. Por outro lado, forçar regras de negócio específicas dentro dele aumentaria o acoplamento e repetiria o problema que a refatoração quer resolver.

## Decisão

O CRUD genérico permanece **infraestrutura compartilhada**, não domínio. Ele é um adapter reutilizável para recursos simples e continua expondo os mesmos contratos.

Regras:

- Casos de uso com regra de negócio relevante ficam em `application`, não no CRUD.
- Recursos simples podem continuar usando o CRUD como adapter de persistência e borda HTTP.
- Validações e hooks específicos podem ser injetados sem mover o framework para o domínio.
- O CRUD não será usado como modelo de domínio do Ticket Cultural.
- Ports só serão introduzidos onde houver uma fronteira real a isolar; não será criada uma interface para cada método por cerimônia.

## Implementação (Fase 18)

A escrita do CRUD é exposta pela porta `CrudEscritaPort`, com token `CRUD_ESCRITA_PORT`. O `CrudService` implementa essa porta e permanece como adapter compartilhado de infraestrutura; cada módulo liga o token ao service do recurso e `ExecutarEscritaCrud` recebe apenas a abstração. Hooks e validadores específicos continuam nos services de cada recurso, sem reescrita das regras do Ticket Cultural. Detalhes em [fase-18](../refactor/fase-18-consolidacao-escrita-crud.md).

## Alternativas consideradas

### Reescrever o CRUD como domínio puro

- Prós: consistência arquitetural imediata.
- Contras: alto custo, risco de regressão em quatro recursos e pouca regra de negócio real para justificar.
- Rejeitada: o CRUD é predominantemente infraestrutura.

### Substituir o CRUD por um repositório por entidade

- Prós: mais controle e menos genéricos.
- Contras: duplicação de paginação, filtros, metadados, soft delete e versionamento.
- Rejeitada: repetiria código já testado.

### Deixar o CRUD intocado e não refatorar nada

- Prós: nenhum risco.
- Contras: mantém o acoplamento e não permite evoluir os módulos com regras próprias.
- Rejeitada: a decisão é mantê-lo como adapter, mas permitir casos de uso ao redor.

## Consequências

- O CRUD continua dependente de TypeORM e NestJS, o que é aceitável para um adapter.
- Módulos com regras complexas podem migrar para casos de uso sem reescrever o CRUD.
- O comportamento de paginação, filtros, soft delete e versionamento permanece estável.
- Uma extração futura continua possível, mas não é pré-requisito da refatoração.

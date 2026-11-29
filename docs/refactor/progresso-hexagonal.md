# Progresso da migração hexagonal

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Último commit: Fase 17 (`refactor(perfis): move roles sync algorithm to application`)

## 1. Como medir

Não existe uma porcentagem única e objetiva de "código hexagonal": infraestrutura continua contendo TypeORM, e isso é esperado. Este balanço usa três métricas separadas:

1. **Borda HTTP** — controllers dependem de portas/casos de uso, não de serviços concretos.
2. **Fluxos de caso de uso** — a orquestração do fluxo está em `application`, com portas e adapters.
3. **Infraestrutura** — persistência, e-mail e cache continuam em adapters/infraestrutura, como manda o ADR-003.

## 2. Fases concluídas

| Fase | Entrega |
|---|---|
| 0 | Baseline, inventário de rotas, ADRs e caracterização |
| 1 | Validação global, DTOs e tratamento de mailer |
| 2 | Login extraído para portas/adapters |
| 3 | Recuperação de senha extraída |
| 4 | Cadastro e consulta de roles extraídos |
| 5 | Reset administrativo de senha extraído |
| 6 | Fachada `AuthService` removida |
| 7 | `RolesGuard` dependente da porta de permissões |
| 8 | Ativação de usuário extraída |
| 9 | Leitura do catálogo de roles extraída |
| 10 | Disparo da sincronização de roles extraído |
| 11 | Controller genérico de CRUD dependente de porta |
| 12 | Separação leitura/escrita e caso de uso `ConsultarCrud` |
| 13 | Caso de uso `ExecutarEscritaCrud` e controllers sem services concretos |
| 14 | `findOne` movido para `ConsultarCrud` com portas de repositório/permissões/máscara |
| 15 | `findAll` movido para `ConsultarCrud` com parsing/máscara no caso de uso |
| 16 | Metadados (`meta`, `filters`, `form`) movidos para `ConsultarCrud` |
| 17 | Algoritmo de sincronização de roles movido para `SincronizarCatalogoRoles` |

## 3. O que já está na hexagonal

| Área | Status |
|---|---|
| Login | 100% |
| Cadastro | 100% |
| Consulta de roles do usuário | 100% |
| Recuperação de senha | 100% |
| Reset administrativo | 100% |
| Ativação de usuário | 100% |
| Catálogo de roles (`GET /roles`) | 100% |
| Disparo do sync (`POST /roles/sync`) | 100% |
| Borda HTTP do CRUD genérico | 100% (leitura e escrita via casos de uso) |
| Leitura do CRUD genérico | 100% (`findAll`, `findOne` e metadados no caso de uso) |
| Escrita do CRUD genérico | Costura criada; lógica ainda no `CrudService` |
| Algoritmo de sincronização de roles | 100% (`application`, com portas de transação/repositório/cache/log) |

## 4. O que falta

O bloco restante é a **escrita do CRUD genérico**:

- mover `create`/`update`/`remove` para `ExecutarEscritaCrud` com portas de repositório e transação;
- mover hooks, validadores e sincronização de relações;
- concorrência otimista e soft-delete.

Esse motor atende `users`, `perfis`, `categorias` e `filmes` e concentra as regras de escrita dos casos de uso de CRUD do Ticket Cultural.

## 5. Estimativa

### Por fluxos de caso de uso

- Operações totalmente extraídas: **14 de 17 ≈ 82%** (9 fluxos customizados + `findOne`, `findAll`, `meta`, `filters`, `form`).
- Operações restantes: **3** (create, update, remove).

### Por borda HTTP

- Todos os controllers atuais dependem de portas/casos de uso: **100%**.
- A leitura está 100% no caso de uso; a escrita tem caso de uso/costura, mas a implementação ainda é o `CrudService`.

### Estimativa global ponderada

Considerando a borda HTTP pronta, os fluxos customizados concluídos, a leitura completa e o sync de roles em `application`, restando apenas a escrita do CRUD genérico, a estimativa é de **~92% da migração hexagonal concluída** e **~8% restante**.

## 6. Fases restantes estimadas

| Fase | Escopo |
|---|---|
| 18 | CRUD: consolidar a escrita como adapter de infraestrutura atrás de `CrudEscritaPort`, sem reescrever os hooks do Ticket Cultural; limpeza e docs finais |

Estimativa: **1 fase** (18). Se a escrita for migrada para dentro do caso de uso, a fase pode ser subdividida.

## 7. O que não entra na porcentagem

- Frontend Angular: fora do escopo do backend hexagonal.
- Schema SQLite, migrations e seed: infraestrutura de banco.
- Regras de produto e casos de uso do Ticket Cultural: devem permanecer funcionalmente iguais.

# Progresso da migração hexagonal

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Último commit: Fase 18 (`refactor(crud): expose write adapter through port`)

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
| 18 | Escrita do CRUD consolidada como adapter de infraestrutura atrás de `CrudEscritaPort` |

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
| Escrita do CRUD genérico | 100% da borda/porta; motor genérico permanece como adapter de infraestrutura (ADR-005) |
| Algoritmo de sincronização de roles | 100% (`application`, com portas de transação/repositório/cache/log) |

## 4. O que falta

**Nada no escopo planejado da migração.**

O `CrudService` continua contendo o algoritmo genérico de escrita. Ele é o adapter compartilhado definido no [ADR-005](../adr/005-crud-generico-como-adapter.md); mover esse algoritmo para `application` exigiria reescrever hooks e validadores que são as próprias regras dos casos de uso do Ticket Cultural.

Resíduos intencionais:

- escrita genérica no adapter de infraestrutura, atrás de `CrudEscritaPort`;
- métodos de leitura legados no `CrudService`, usados apenas por testes de caracterização (a produção usa `ConsultarCrud`);
- frontend, schema, migrations e seed fora do escopo do backend hexagonal.

## 5. Estimativa

### Por fluxos de caso de uso

- Operações com fronteira hexagonal (porta/caso de uso): **17 de 17 = 100%**.
- Operações com lógica totalmente em `application`: **14 de 17 ≈ 82%** (9 fluxos customizados + `findOne`, `findAll`, `meta`, `filters`, `form`).
- As 3 operações de escrita (`create`, `update`, `remove`) ficam no adapter por decisão do ADR-005, não por pendência.

### Por borda HTTP

- Todos os controllers dependem de portas/casos de uso: **100%**.
- Leitura e escrita do CRUD passam por `ConsultarCrud`/`ExecutarEscritaCrud`; a escrita recebe apenas `CrudEscritaPort`.

### Estimativa global ponderada

- **100% do escopo planejado da migração** concluído; **0% pendente**.
- Pela métrica mais estrita de lógica de negócio inteiramente em `application`, **~82% (14/17)**, com as 3 escritas no adapter de infraestrutura por decisão arquitetural.

## 6. Fases restantes estimadas

**Nenhuma.** A migração planejada termina na Fase 18.

## 7. O que não entra na porcentagem

- Frontend Angular: fora do escopo do backend hexagonal.
- Schema SQLite, migrations e seed: infraestrutura de banco.
- Regras de produto e casos de uso do Ticket Cultural: devem permanecer funcionalmente iguais.

# Progresso da migração hexagonal

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Último commit: Fase 12 (`refactor(crud): add read use case seam to generic controller`)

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
| Borda HTTP do CRUD genérico | 100% (leitura e escrita em portas separadas) |
| Leitura do CRUD genérico | Costura criada; lógica ainda no `CrudService` |
| Escrita do CRUD genérico | Porta criada; sem caso de uso próprio |
| Algoritmo interno do `RolesSyncService` | Pendente (fica em infraestrutura) |

## 4. O que falta

O bloco restante é o **motor de CRUD genérico**:

- mover `findAll`/`findOne`/metadados para `ConsultarCrud` com portas de repositório;
- criar casos de uso de escrita (`create`, `update`, `remove`);
- mover parsing de query, filtros, ordenação, paginação e mascaramento;
- mover hooks, validadores e sincronização de relações;
- concorrência otimista e soft-delete.

Esse motor atende `users`, `perfis`, `categorias` e `filmes`. Ele concentra as regras dos casos de uso de CRUD do Ticket Cultural, por isso a migração deve ser fatiada por operação e protegida pela caracterização HTTP existente.

## 5. Estimativa

### Por fluxos de caso de uso

- Fluxos totalmente extraídos: **9**.
- Operações genéricas pendentes: **8**.
- Total: **17**.
- Percentual totalmente extraído: **9/17 ≈ 53%**.
- A costura de leitura adiciona uma fronteira, mas ainda não move a lógica.

### Por borda HTTP

- Todos os controllers atuais dependem de portas/casos de uso: **100%**.
- O CRUD genérico tem portas separadas de leitura e escrita; a escrita ainda é satisfeita diretamente pelo `CrudService`.

### Estimativa global ponderada

Considerando a borda HTTP pronta, os fluxos customizados concluídos, a costura de leitura e o motor de CRUD ainda legado, a estimativa é de **~63% da migração hexagonal concluída** e **~37% restante**.

## 6. Fases restantes estimadas

| Fase | Escopo |
|---|---|
| 13 | CRUD: costura de escrita (`create`/`update`/`remove`) com casos de uso |
| 14 | CRUD: mover lógica de leitura para `ConsultarCrud` com portas de repositório |
| 15 | CRUD: mover escrita, metadados, query, filtros, mascaramento e hooks |
| 16 | Consolidação: algoritmo do sync em `application`, limpeza de legado e docs finais |

Estimativa: **4 fases** (13–16). A Fase 15 pode ser dividida se a query e os hooks exigirem mais granularidade.

## 7. O que não entra na porcentagem

- Frontend Angular: fora do escopo do backend hexagonal.
- Schema SQLite, migrations e seed: infraestrutura de banco.
- Regras de produto e casos de uso do Ticket Cultural: devem permanecer funcionalmente iguais.

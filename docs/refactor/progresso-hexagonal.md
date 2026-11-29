# Progresso da migração hexagonal

Data: 29/11/2026  
Branch: `refactor/hexagonal-architecture`  
Último commit: Fase 15 (`refactor(crud): move findAll logic to read use case`)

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
| Leitura do CRUD genérico | `findAll` e `findOne` movidos; metadados delegados |
| Escrita do CRUD genérico | Costura criada; lógica ainda no `CrudService` |
| Algoritmo interno do `RolesSyncService` | Pendente (fica em infraestrutura) |

## 4. O que falta

O bloco restante é o **motor de CRUD genérico**:

- mover metadados (`getMeta`, `getFilterMeta`, `getFormMeta`);
- mover `create`/`update`/`remove` para `ExecutarEscritaCrud` com portas de repositório e transação;
- mover hooks, validadores e sincronização de relações;
- concorrência otimista e soft-delete.

Esse motor atende `users`, `perfis`, `categorias` e `filmes`. Ele concentra as regras dos casos de uso de CRUD do Ticket Cultural, por isso a migração deve ser fatiada por operação e protegida pela caracterização HTTP existente.

## 5. Estimativa

### Por fluxos de caso de uso

- Operações totalmente extraídas: **11 de 17 ≈ 65%** (9 fluxos customizados + `findOne` + `findAll`).
- Operações restantes: **6** (create, update, remove, meta, filters, form).

### Por borda HTTP

- Todos os controllers atuais dependem de portas/casos de uso: **100%**.
- O CRUD genérico tem casos de uso e portas separadas; `findAll`/`findOne` já executam a lógica no caso de uso, as demais operações ainda usam o `CrudService`.

### Estimativa global ponderada

Considerando a borda HTTP pronta, os fluxos customizados concluídos, as costuras de leitura/escrita e o motor de CRUD ainda legado, a estimativa é de **~80% da migração hexagonal concluída** e **~20% restante**.

## 6. Fases restantes estimadas

| Fase | Escopo |
|---|---|
| 16 | CRUD: mover metadados e a escrita para portas de repositório/transação |
| 17 | Consolidação: algoritmo do sync em `application`, limpeza de legado e docs finais |

Estimativa: **2 fases** (16–17). A Fase 16 pode ser dividida se metadados e escrita exigirem mais granularidade.

## 7. O que não entra na porcentagem

- Frontend Angular: fora do escopo do backend hexagonal.
- Schema SQLite, migrations e seed: infraestrutura de banco.
- Regras de produto e casos de uso do Ticket Cultural: devem permanecer funcionalmente iguais.

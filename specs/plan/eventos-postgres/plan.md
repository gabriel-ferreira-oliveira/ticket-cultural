# Plano de correção: persistência PostgreSQL do módulo de Eventos

**Data:** 2026-12-07  
**Origem:** solicitação do usuário e inspeção do código/logs  
**Status:** diagnóstico concluído; plano para implementação

## Resumo

O cadastro de evento falha antes de inserir o registro. O backend registra `EntityMetadataNotFoundError: No metadata for "Evento" was found.` quando `CriarEventoUseCase` consulta eventos existentes. A entidade `Evento` está em `TypeOrmModule.forFeature([Evento])`, mas não consta em `postgresDataSourceOptions.entities`, usado pela conexão padrão.

Há um segundo bloqueio que viria após a correção da metadata: a tabela `public.eventos` não existe no PostgreSQL consultado e nenhuma migration PostgreSQL atual a cria. A migration antiga em `database/migrations/` usa tipos SQLite e não está incluída no glob de migrations PostgreSQL.

O plano mantém uma única conexão PostgreSQL compartilhada. A entidade será registrada no catálogo central da conexão e sua tabela será criada por migration PostgreSQL específica; a lógica de negócio, repositório, integração e contrato de consulta permanecerão encapsulados no módulo de Eventos. Nenhum módulo consumidor existente será modificado.

## Evidências e causa

1. Os logs do serviço mostram o erro de metadata no caminho `CriarEventoUseCase.executar` → `EventoRepository.listar`, antes de chegar a `EventoRepository.criar`.
2. `EventoModule` registra `TypeOrmModule.forFeature([Evento])`, mas a opção `entities` de `database/postgres-data-source.ts` lista Assento e outras entidades, não `Evento`.
3. Uma consulta somente de leitura ao PostgreSQL retornou `NULL` para `to_regclass('public.eventos')`: a tabela não existe atualmente.
4. `database/migrations/1793400000000-CreateEventos.ts` usa `datetime` e defaults SQLite; a conexão PostgreSQL carrega apenas `database/migrations-postgres/*`.
5. O módulo de assentos já usa `@InjectRepository` com o DataSource padrão e um port de aplicação. O módulo de Eventos já segue parte do mesmo padrão (`EventoPort` + `EventoRepository`), mas sua entidade não foi registrada na conexão.

**Causa imediata:** metadata TypeORM ausente para `Evento`.  
**Causa subsequente:** tabela PostgreSQL ausente; corrigir apenas a metadata não concluiria o cadastro.

## Technical Context

- **Backend:** NestJS 11, TypeScript, TypeORM.
- **Banco alvo:** PostgreSQL, porta 5432.
- **Conexão:** DataSource único configurado em `database/postgres-data-source.ts`, compartilhado pelo `AppModule`.
- **Módulos envolvidos:** `evento/` e o registro compartilhado de entidades/migrations PostgreSQL.
- **Testes:** Jest; testes unitários do caso de uso e adapter, mais integração isolada com PostgreSQL. O helper `postgresTestOptions` protege o banco de teste exigindo `DB_NAME_TEST` com `test` no nome.
- **Restrições:** não criar uma segunda conexão DataSource dentro de `EventoModule`; não ativar `synchronize` em produção; não alterar regras de negócio nem módulos consumidores.

## Decisões de implementação

- **Recomendado:** incluir `Evento` explicitamente em `postgresDataSourceOptions.entities`. É uma alteração pequena no registro compartilhado necessário para que o DataSource padrão conheça a entidade; o restante do código afetado continua restrito ao módulo de Eventos.
- **Rejeitado:** criar um DataSource/conexão exclusivo em `EventoModule`, pois duplicaria pools/configuração e fragmentaria transações e migrations.
- **Rejeitado:** habilitar `autoLoadEntities` globalmente apenas para corrigir Eventos; amplia o comportamento do registro para todos os módulos sem necessidade.
- **Rejeitado:** usar `synchronize` para criar a tabela em produção; o schema deve ser versionado e reproduzível por migration PostgreSQL.
- **Reuso:** expor um port de consulta somente-leitura pelo `EventoModule` para futuros módulos consumidores. Consumidores dependerão do contrato de aplicação, não de `Repository<Evento>` nem da configuração do PostgreSQL. Não migrar agora os adapters de Assentos/TV nem presumir quais consultas futuros consumidores precisarão.

## Constitution Check

- **Clean Architecture e separação por domínio (AGENT.md):** PASS — caso de uso continua dependendo de port; TypeORM fica no adapter.
- **Configuração única de persistência e migrations versionadas (AGENT.md / arquitetura):** PASS — registro central explícito e migration PostgreSQL específica.
- **Escopo apenas Eventos:** PASS com limite técnico — registrar a entidade no DataSource compartilhado é inevitável; não muda comportamento de domínio dos outros módulos. Migration e contrato exportado são específicos de Eventos.
- **Constitution:** não foi encontrado `constitution.md`; seguir `AGENT.md` e `specs/arquitetura.md`.
- **Regras NestJS em `.agents/rules/`:** os caminhos citados pelo `AGENT.md` não existem neste workspace; seguir os padrões observáveis dos módulos de Assentos e Eventos.

## Applied Guidelines

- Sem guideline de migração de tecnologia aplicável.
- Na execução, seguir os padrões existentes de NestJS/TypeORM, os ports/adapters do módulo de Assentos e as diretrizes TDD/NestJS descritas em `AGENT.md`.

## Etapas de implementação

### Etapa 1 — Registrar a entidade e versionar o schema PostgreSQL

**Requisitos:** REQ-001, REQ-002, REQ-003

#### 1.1 Registrar `Evento` no DataSource padrão

Adicionar a importação e a entidade `Evento` a `postgresDataSourceOptions.entities` em `apps/backend/src/database/postgres-data-source.ts`. Manter `TypeOrmModule.forFeature([Evento])` no `EventoModule`; não criar conexão nomeada ou DataSource próprio para Eventos. Incluir teste que verifique que as opções padrão contêm `Evento`.

- [ ] T001 [Plan:1.1] Registrar `Evento` em `postgresDataSourceOptions.entities` em `apps/backend/src/database/postgres-data-source.ts` e cobrir a opção de entidade em teste focado.

#### 1.2 Criar migration PostgreSQL da tabela `eventos`

Adicionar migration em `apps/backend/src/database/migrations-postgres/` alinhada à entidade e `BaseEntity`: UUID/versão, datas de criação/atualização/exclusão, `ultimoUsuarioId` inteiro e os campos de Evento. Implementar `down` reversível. Não reutilizar nem editar a migration SQLite legada.

- [ ] T002 [Plan:1.2] Criar migration reversível PostgreSQL de `eventos` em `apps/backend/src/database/migrations-postgres/`, compatível com `Evento` e `BaseEntity`.

### Etapa 2 — Validar o fluxo real de criação

**Requisitos:** REQ-001, REQ-003, REQ-004

#### 2.1 Testar metadata, migration e persistência com PostgreSQL isolado

Adicionar teste de integração usando o PostgreSQL na porta 5432 e um banco de teste dedicado. Aplicar migrations sem `synchronize`, verificar que o DataSource contém metadata de `Evento`, persistir e recuperar um registro e limpar o ambiente de teste. Nunca executar migration destrutiva nem limpeza no banco de produção.

- [ ] T003 [Plan:2.1] Adicionar teste de integração PostgreSQL isolado que aplica migrations e prova criação/leitura de `Evento` sem `synchronize`.

#### 2.2 Preservar regras de negócio no fluxo de cadastro

Manter o fluxo existente de `CriarEventoUseCase`: conflito de data, campos obrigatórios e antecedência de emissão continuam validados antes da persistência. Cobrir o caminho de sucesso e assegurar que falhas TypeORM não sejam convertidas em resposta de sucesso. Validar também o contrato HTTP `POST /eventos` em ambiente de teste autenticado, se o setup E2E existente permitir.

- [ ] T004 [Plan:2.2] Cobrir criação bem-sucedida e regressões das validações de negócio em `apps/backend/src/evento/application/use-cases/criar-evento.use-case.spec.ts` e testes HTTP existentes.

### Etapa 3 — Preparar consulta reutilizável para dependências futuras

**Requisitos:** REQ-005

#### 3.1 Publicar contrato de consulta do módulo

Definir um port estreito de consulta somente-leitura em `apps/backend/src/evento/application/ports/`, implementado pelo adapter TypeORM existente e exposto pelo `EventoModule` por token de injeção. Futuros consumidores importam o módulo/contrato e não acessam `Repository<Evento>` nem repetem configurações de host/porta/credenciais. Não alterar `AssentosModule` ou outros consumidores nesta entrega.

- [ ] T005 [Plan:3.1] Publicar port somente-leitura de Eventos por token no `EventoModule`, mantendo TypeORM interno e sem alterar módulos consumidores existentes.

## Project Structure

```text
apps/backend/src/
  database/
    postgres-data-source.ts                 # registro explícito de Evento na conexão padrão
    migrations-postgres/
      <timestamp>-CreateEventos.ts          # schema PostgreSQL versionado
  evento/
    application/ports/
      evento-consulta.port.ts               # contrato de leitura para futuros consumidores
    evento.module.ts                        # vinculação/exportação do token
    infrastructure/
      typeorm-evento-repositorio.adapter.ts # implementação TypeORM já existente
```

## Estratégia de validação

- Testes unitários do caso de uso: sucesso, conflito de data, campos obrigatórios e antecedência.
- Testes de integração TypeORM/PostgreSQL em banco de teste dedicado com migration real, sem `synchronize`.
- Teste de contrato/DI para garantir que o port público resolve pelo adapter do módulo.
- Verificação manual ou E2E do `POST /eventos` autenticado, com payload válido e sem conflito.
- Aceite: conexão única compartilhada; metadata presente; migration cria a tabela e o rollback a remove; criação persiste e retorna o evento; regras de negócio não mudam; outros módulos não são alterados.
- **Pré-condição ambiental:** garantir que `DB_HOST`/`DB_PORT` apontem para o serviço PostgreSQL de teste (porta 5432) e que `DB_NAME_TEST` seja um banco descartável com `test` no nome. Não usar `.env` de produção.

## Requirement Mapping

| REQ ID | Descrição | Plan Items | Evidência de implementação |
|---|---|---|---|
| REQ-001 | Cadastro de evento consulta e persiste usando metadata válida no PostgreSQL. | 1.1, 2.1, 2.2 | `postgres-data-source.ts`, adapter TypeORM, teste de integração e `POST /eventos`. |
| REQ-002 | O módulo de Eventos usa o DataSource padrão, sem criar uma conexão duplicada. | 1.1 | `postgres-data-source.ts`, `evento.module.ts` e teste de composição. |
| REQ-003 | A tabela de Eventos existe em PostgreSQL por migration versionada e reversível. | 1.2, 2.1 | Migration em `migrations-postgres/` e teste aplicando migration. |
| REQ-004 | As validações e o comportamento de negócio do cadastro permanecem preservados. | 2.2 | `criar-evento.use-case.spec.ts` e teste HTTP. |
| REQ-005 | Futuros módulos podem consultar Eventos por contrato sem acoplamento a TypeORM/configuração do banco. | 3.1 | `evento-consulta.port.ts`, provider/export do `EventoModule` e teste de DI. |

## Notas de escopo

Este documento é um plano, não uma implementação. O erro foi identificado nos logs existentes; o banco foi consultado apenas para verificar a existência da tabela. A tabela ausente é uma verificação de estado do ambiente observado, não uma migration aplicada nesta tarefa.

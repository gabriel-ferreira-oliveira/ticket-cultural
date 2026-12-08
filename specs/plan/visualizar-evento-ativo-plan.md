# Plano de Implementação — Visualizar Evento Ativo do Dia

**Data:** 2026-12-08

**Requisito principal:** RF006.05

**Caso de uso:** UC006.05 — *Especificação_Caso_Uso-Manter_Evento.docx*, versão 1.6
**Escopo desta entrega:** plano elaborado antes da implementação e atualizado após sua execução. O status das tarefas, validações e pendências encontra-se ao final deste documento.

## Bases da análise

- Caso de uso anexado: `/home/ccgblkrpr/Downloads/Especificacao_Caso_Uso-Manter_Evento.docx`, versão 1.6, especialmente UC006.01, UC006.04 e UC006.05, incluindo suas validações, fluxos alternativos e exceção.
- Especificação de permissões: `specs/perfis-funcionalidades-roles.md`, confrontada com a matriz de runtime em `apps/backend/src/perfis/domain/matriz-permissoes-rf007.ts`.
- Estado implementado: `apps/backend/src/evento/`, `apps/backend/src/auth/permissions/` e `apps/frontend/src/app/pages/eventos/`, além das rotas e do menu do frontend.

## Objetivo e resumo

Permitir que Funcionário e Administrador consultem, em uma tela de operação somente leitura, o evento cuja janela de emissão está aberta no instante da consulta. A regra deve ser aplicada no backend, não somente como filtro visual. A busca deve excluir registros excluídos logicamente e deixar um ponto único de extensão para os estados Cancelado e Desabilitado, que ainda não existem no ciclo de vida implementado.

A listagem e a gestão genéricas de eventos permanecem restritas ao Administrador. A permissão nova habilita apenas a consulta operacional do evento ativo; ela não concede ao Funcionário acesso a `/eventos` nem a ações de criação, edição, exclusão, cancelamento ou desabilitação.

## Evidências e estado atual

### Permissões

- O catálogo canônico RF007 está em `apps/backend/src/perfis/domain/matriz-permissoes-rf007.ts`. Ele declara `eventos:ver-ativo` e `eventos:listar-todos`.
- A lista de permissões do perfil Funcionário inclui `eventos:ver-ativo`, mas não inclui `eventos:listar-todos`.
- O perfil Administrador (`perfil === 2`) recebe todas as roles registradas em `RolesCatalog`; o perfil Funcionário recebe apenas as roles registradas que correspondem à matriz.
- `RolesCatalog` é alimentado por `@Operation(...)`. Não foi encontrada operação `@Operation('eventos:ver-ativo')` nem uma rota dedicada de consulta ativa. Portanto, a permissão está declarada na matriz, mas ainda não está conectada a um endpoint utilizável.
- O CRUD genérico do módulo usa `eventos:read` nas consultas e `eventos:create`, `eventos:update` e `eventos:delete` nas mutações. A rota e o item de menu `/eventos` exigem `eventos:read`; não existe item “Evento do Dia”. O Funcionário não recebe `eventos:read` e, assim, não deve acessar a listagem/gestão genérica.
- O plano deve manter `eventos:ver-ativo` como permissão própria para a consulta operacional. Não deve reutilizar `eventos:read` nem adicionar a permissão de listagem ao Funcionário.

### Módulo de eventos e lacunas

- O módulo está organizado em entidade, casos de uso, porta de repositório, adaptador TypeORM, controller e página Angular. O controller REST existente é criado por `createCrudController`.
- `Evento` herda de `BaseEntity`, que fornece `deletedAt` para exclusão lógica. A listagem paginada já filtra `deletedAt IS NULL`.
- Os campos de tempo existentes são `data_horario_inicio`, `data_horario_fim`, `antecedencia_emissao_hora` e `tempo_tolerancia`. O DTO documenta antecedência em horas e tolerância em minutos.
- O status atual é derivado somente dos horários (`Não Iniciado`, `Em Andamento`, `Concluído`) por `calcularStatusEvento`, inclusive em `@AfterLoad`. Não existe estado persistido/operacional de cancelamento ou desabilitação, nem uma propriedade `ativo` na entidade de evento.
- `eventoCrudConfig` e a página atual expõem o CRUD geral. Não há caso de uso, consulta ou tela específicos para o evento ativo.
- O repositório possui uma verificação de unicidade por dia civil (`obterIntervaloDoDia`), usada na criação e edição. Isso bloqueia dois eventos com início em qualquer horário do mesmo dia.

### Divergência a preservar e reconciliar

O caso de uso v1.6, na validação de UC006.01, diz que a unicidade é por data e hora de início e admite mais de um evento no mesmo dia em horários distintos. O comportamento atual do repositório é mais restritivo e bloqueia a data inteira. O solicitante esclareceu que eventos na mesma data não são persistidos; este plano considera essa regra vigente e não propõe alterá-la. Antes de executar o plano, a especificação UC006.01 deve ser conciliada com essa regra para que não permaneça contraditória.

A regra de um evento por data reduz a possibilidade de concorrência, mas não garante por si só que janelas de eventos de datas diferentes não se sobreponham: os DTOs não limitam a antecedência nem a tolerância a um máximo que impeça isso. A implementação não seleciona silenciosamente o primeiro resultado: se mais de um evento estiver ativo, retorna conflito explícito. A divergência textual entre UC006.01 (data/hora) e a validação atual (um evento por data) permanece registrada para reconciliação formal do caso de uso.

## Regras e validações a cobrir

1. **Autenticação e autorização:** somente usuário autenticado com `eventos:ver-ativo` pode consultar. A API deve responder 401 sem autenticação e 403 sem essa permissão. Funcionário e Administrador devem ter acesso à mesma consulta.
2. **Janela fechada nos limites:** considerando o instante `agora`, a janela é inclusiva nas duas extremidades:
   - início: `data_horario_inicio - antecedencia_emissao_hora` horas;
   - fim: `min(data_horario_inicio + tempo_tolerancia` minutos, `data_horario_fim)`;
   - o evento atende a RF006.05 se `agora >= início` e `agora <= fim`.
3. **Unidades e timestamps:** converter horas e minutos segundo os contratos atuais dos campos. Comparar instantes, sem misturar hora local do navegador e UTC. Definir e documentar o fuso de negócio usado para “hoje” no cenário do próximo evento; o helper atual de dia usa o fuso local do processo.
4. **Elegibilidade:** excluir sempre `deletedAt != null`. Excluir estados `Cancelado` e `Desabilitado` por uma política central de elegibilidade, preparada para ser conectada ao modelo de estados quando esse ciclo de vida for implementado. Não inventar transições, colunas ou comportamento de cancelamento/desabilitação nesta entrega.
5. **Status derivado:** não usar `Concluído` como substituto da regra temporal; a janela e as extremidades definidas acima são a fonte da elegibilidade presente. O status atual é derivado e pode ser recalculado ao carregar a entidade.
6. **Sem evento ativo (FA1):** retornar ausência de evento como resultado normal de consulta; exibir “Não há evento ativo para emissão de ingressos no momento.” e manter a ação de emissão indisponível.
7. **Evento previsto para hoje, fora da janela (FA2):** quando não houver evento ativo, consultar o próximo evento elegível do dia cuja janela ainda não abriu; exibir título e horário previsto de abertura, sem habilitar emissão.
8. **Falha técnica (FE1):** distinguir erro de consulta de resultado vazio; registrar a falha conforme o mecanismo de `LogSistema`/RNF01 disponível e apresentar orientação para tentar novamente. Não converter falhas em resposta vazia de sucesso.
9. **Somente leitura (R3):** a tela operacional não oferece controles de criação, edição, cancelamento, desabilitação ou exclusão. A proteção não pode depender apenas de ocultar botões.
10. **Sobreposição entre datas:** validar a hipótese de no máximo um evento elegível no instante consultado. Até essa regra estar definida, nunca escolher arbitrariamente um evento em caso de múltiplos resultados.
11. **Integração operacional (R4):** disponibilizar o identificador do evento selecionado para os fluxos existentes de emissão e mapa. A UI não substitui a autorização nem a validação de elegibilidade próprias desses endpoints; verificar essa integração durante a implementação.

## Decisões técnicas propostas

- **Permissão dedicada:** proteger a nova consulta com `@Operation('eventos:ver-ativo')`. A decoração deve registrar a role no catálogo dinâmico; a sincronização existente deve disponibilizá-la ao perfil Administrador, enquanto a matriz já autoriza o Funcionário.
- **Endpoint específico:** criar uma consulta operacional dedicada, separada do CRUD genérico, com contrato de resposta explícito para evento ativo e, quando aplicável, próximo evento. Não aceitar filtros arbitrários do cliente para determinar a elegibilidade.
- **Leitura de aplicação:** introduzir um caso de uso e uma porta de consulta dedicados, reutilizando a entidade e o adaptador TypeORM existentes. A consulta deve filtrar exclusão lógica na origem, limitar candidatos e aplicar a política temporal de forma consistente. Evitar carregar toda a listagem genérica para filtrar no navegador.
- **Política de elegibilidade extensível:** concentrar os critérios em um único ponto de domínio/aplicação, com exclusão de soft delete agora e integração explícita aos estados Cancelado/Desabilitado quando implementados. Não modelar esses estados como mudanças de status automáticas temporárias.
- **Instante controlável:** passar um único instante de referência à consulta/caso de uso para que seleção do evento ativo e do próximo evento sejam consistentes e testáveis sem depender do relógio real.
- **Tela separada:** adicionar a experiência “Evento do Dia” sem transformar a página de CRUD atual em uma lista filtrada. Exibir estados de carregamento, vazio, próximo evento, erro e conteúdo ativo; mostrar apenas dados operacionais e atalhos permitidos.
- **Autorização dupla:** proteger endpoint e rota Angular com `eventos:ver-ativo`. Manter também a proteção atual de `/eventos` e do CRUD. O guard do frontend é UX, não barreira de segurança.

## Skills de execução previstas

- `generic-crud-usecase` e `nestjs-best-practices`: manter a consulta separada do CRUD de gestão, usando porta, caso de uso, controller e adaptador conforme os padrões existentes.
- `nestjs-testing-expert`: cobrir permissão, regra temporal, consulta e respostas de erro no backend.
- `angular-testing`: cobrir rota/menu, estados da tela e comportamento por role no frontend.
- `clean-code`: manter a regra de elegibilidade nomeada, centralizada e sem lógica extensa inline.
- TDD é a prática mandatória do repositório para a implementação futura.
- Nenhuma guideline de migração tecnológica se aplica a esta funcionalidade.

## Etapas de implementação

### Fase 1 — Fundamentos e autorização

#### Plano 1.1 — Formalizar contrato de elegibilidade e casos-limite

- **Requisitos:** RF006.05; UC006.05-R1.
- **Descrição:** registrar em teste/contrato as unidades (horas para antecedência, minutos para tolerância), limites inclusivos, exclusão de `deletedAt`, ausência de estados Cancelado/Desabilitado e a regra de um evento por data. Resolver antes da execução a divergência entre UC006.01 e o comportamento atual e definir o tratamento de janelas sobrepostas entre datas.

#### Tarefas

- [ ] T001 [Plan:1.1] Reconciliar formalmente a divergência entre a unicidade por dia validada no sistema e a regra de data/hora descrita em UC006.01.

#### Plano 1.2 — Conectar a permissão específica ao backend e à matriz

- **Requisitos:** RF006.05; UC006.05-R2 e R3.
- **Descrição:** declarar a role no método protegido da nova consulta usando `@Operation('eventos:ver-ativo')`; confirmar que a sincronização dinâmica a vincula ao Administrador e que o perfil Funcionário a recebe pela matriz. Garantir que o Funcionário não passe a receber `eventos:read` ou ações de gestão.

#### Tarefas

- [x] T002 [Plan:1.2] Adicionar testes para `eventos:ver-ativo` no perfil Funcionário e no Administrador em `apps/backend/src/auth/permissions/permissions.service.spec.ts`, preservando a negação de `eventos:read` ao Funcionário.

### Fase 2 — Consulta backend do evento ativo

#### Plano 2.1 — Implementar regra/política e consulta dedicada

- **Requisitos:** RF006.05; UC006.05-R1 e R4.
- **Descrição:** criar política de elegibilidade e caso de uso de consulta que receba um instante e use a fórmula temporal documentada. Estender a porta de leitura e o adaptador TypeORM para filtrar exclusão lógica e retornar a consulta operacional sem usar o endpoint paginado de gestão. Preparar o único ponto de integração para estados futuros Cancelado/Desabilitado sem implementar esses estados agora.

#### Tarefas

- [x] T003 [Plan:2.1] Criar testes de fronteira para a política temporal em `apps/backend/src/evento/domain/evento-elegibilidade.util.spec.ts`, incluindo conversão de horas/minutos e `min(data_horario_inicio + tolerância, data_horario_fim)`.
- [x] T004 [Plan:2.1] Implementar a política central de elegibilidade em `apps/backend/src/evento/domain/evento-elegibilidade.util.ts`, separando soft delete e estados futuros da regra temporal.
- [x] T005 [Plan:2.1] Criar a porta e o caso de uso de consulta em `apps/backend/src/evento/application/ports/evento-ativo.port.ts` e `apps/backend/src/evento/application/use-cases/consultar-evento-ativo.use-case.ts`, com instante de referência fornecido pelo chamador.
- [x] T006 [Plan:2.1] Testar consulta, próximo evento e ausência de candidato em `apps/backend/src/evento/application/use-cases/consultar-evento-ativo.use-case.spec.ts`.
- [x] T007 [Plan:2.1] Estender `apps/backend/src/evento/infrastructure/typeorm-evento-repositorio.adapter.ts` com leitura operacional que exclua soft deletes e não carregue a listagem inteira; cobrir a consulta no arquivo `apps/backend/src/evento/infrastructure/typeorm-evento-repositorio.adapter.spec.ts`.

#### Plano 2.2 — Expor endpoint autenticado e contrato de resposta

- **Requisitos:** RF006.05; UC006.05-R2, R3 e R4.
- **Descrição:** adicionar endpoint dedicado no módulo/controller de eventos, protegido pela permissão específica, com resultado explícito de evento ativo e indicação do próximo evento elegível do dia quando aplicável. Não permitir mutações nem critérios de seleção controlados pelo cliente. Em múltiplos resultados ativos, não escolher arbitrariamente; aplicar a política de sobreposição definida na Fase 1.

#### Tarefas

- [x] T008 [Plan:2.2] Definir o DTO de resposta de leitura em `apps/backend/src/evento/dto/evento-ativo.dto.ts`, distinguindo evento ativo, próximo evento e ausência.
- [x] T009 [Plan:2.2] Registrar o caso de uso e o adaptador no módulo em `apps/backend/src/evento/evento.module.ts` e criar a rota de leitura protegida em controller específico.
- [x] T010 [Plan:2.2] Adicionar testes de autorização e resposta do endpoint em `apps/backend/src/evento/evento-ativo.controller.spec.ts`, verificando o formato dos resultados e o tratamento explícito de conflito se houver mais de um evento ativo.

### Fase 3 — Experiência frontend

#### Plano 3.1 — Adicionar rota/menu “Evento do Dia”

- **Requisitos:** RF006.05; UC006.05-R2 e R3.
- **Descrição:** criar rota e item de menu protegidos por `eventos:ver-ativo`, visíveis a Funcionário e Administrador. Manter a rota `/eventos` e o menu de gestão protegidos por `eventos:read`, exclusivos do Administrador.

#### Tarefas

- [x] T011 [Plan:3.1] Adicionar a rota “Evento do Dia” protegida por `eventos:ver-ativo` em `apps/frontend/src/app/app.routes.ts`, mantendo `/eventos` protegido por `eventos:read`.
- [x] T012 [Plan:3.1] Adicionar o item de menu “Evento do Dia” em `apps/frontend/src/app/core/components/sidebar/sidebar-menu.config.ts` e testar visibilidade por role no teste existente do menu.

#### Plano 3.2 — Implementar tela somente leitura e atalhos

- **Requisitos:** RF006.05; UC006.05-R3 e R4; FA1 e FA2.
- **Descrição:** consumir o endpoint dedicado e apresentar título, descrição, horários, status derivado e encerramento da janela; apresentar estado vazio com emissão desabilitada, próximo evento de hoje com horário de abertura e erro recuperável. Para evento ativo, oferecer atalhos para emissão e mapa com o ID retornado, sem adicionar ações de gestão.

#### Tarefas

- [x] T013 [Plan:3.2] Criar o cliente do endpoint em `apps/frontend/src/app/pages/eventos/evento-ativo.service.ts` e cobrir seu contrato no arquivo `apps/frontend/src/app/pages/eventos/evento-ativo.service.spec.ts`.
- [x] T014 [Plan:3.2] Criar a tela somente leitura em `apps/frontend/src/app/pages/eventos/evento-ativo-page.component.ts` e template adjacente, com loading, conteúdo, vazio, próximo evento e erro recuperável.
- [x] T015 [Plan:3.2] Testar em `apps/frontend/src/app/pages/eventos/evento-ativo-page.component.spec.ts` os estados FA1/FA2/FE1, ausência de controles de gestão e passagem do ID ao mapa operacional.

### Fase 4 — Testes de integração, segurança e documentação

#### Plano 4.1 — Validar regras de domínio e consulta

- **Requisitos:** RF006.05; UC006.05-R1; FA1 e FA2.
- **Descrição:** cobrir antes/dentro/exatamente no início/exatamente no fim/depois da janela; conversão horas/minutos; limite superior calculado por `min(...)`; registro soft-deleted; evento próximo do dia; status Cancelado/Desabilitado quando o modelo for conectado; e múltiplos eventos resultantes da consulta.

#### Tarefas

- [x] T016 [Plan:4.1] Completar os testes da política e do repositório para eventos excluídos, estados futuros e a cardinalidade definida para janelas sobrepostas em `apps/backend/src/evento/domain/evento-elegibilidade.util.spec.ts` e `apps/backend/src/evento/infrastructure/typeorm-evento-repositorio.adapter.spec.ts`.

#### Plano 4.2 — Validar autorização ponta a ponta e UX de erro

- **Requisitos:** UC006.05-R2, R3 e R4; FE1.
- **Descrição:** comprovar que Funcionário e Administrador consultam o evento ativo; Funcionário recebe 403 ao tentar a listagem/gestão genérica; usuário sem a role não acessa endpoint nem rota; ações de gestão não aparecem na tela operacional; falha técnica é registrada e exibida como erro, não como “sem evento”; e os atalhos continuam sujeitos às autorizações dos respectivos módulos.

#### Tarefas

- [ ] T017 [Plan:4.2] Criar ou atualizar testes e2e do backend em `apps/backend/test/` para validar as roles Funcionário/Administrador, a negação da listagem ao Funcionário e os status 401/403 do novo endpoint.
- [x] T018 [Plan:4.2] Integrar e validar o ID do evento no mapa operacional; registrar a ausência do fluxo CU04 de emissão sem apontar para rota inexistente.

#### Plano 4.3 — Atualizar documentação do módulo e permissão

- **Requisitos:** RF006.05; UC006.05-R1 a R4.
- **Descrição:** atualizar documentação de permissões/rotas e contrato do endpoint, reconciliar a regra de unicidade diária do UC006.01 e registrar como os estados de cancelamento e desabilitação serão acoplados quando forem implementados.

#### Tarefas

- [x] T019 [Plan:4.3] Atualizar `specs/perfis-funcionalidades-roles.md` e este plano com `eventos:ver-ativo`, público do endpoint, regra temporal, restrições do Funcionário e estados futuros pendentes.
- [x] T020 [Plan:4.3] Executar testes direcionados de backend/frontend e shared utils, typecheck e builds dos pacotes afetados; registrar resultados e pendências abaixo.

## Estratégia de validação e critérios de aceite

| Cenário | Resultado exigido |
|---|---|
| Funcionário autenticado com `eventos:ver-ativo` | Pode consultar o evento ativo; não recebe acesso à listagem/gestão genérica. |
| Administrador autenticado | Pode consultar o evento ativo e continua acessando a gestão genérica. |
| Consulta sem role / sem autenticação | Backend nega com 403 / 401, respectivamente. |
| Instante imediatamente antes da abertura | Evento não ativo. |
| Instante igual à abertura | Evento ativo. |
| Instante igual ao encerramento calculado | Evento ativo, conforme intervalo inclusivo do caso de uso. |
| Instante após o encerramento calculado | Evento não ativo. |

## Status de implementação

- **Implementado:** `GET /evento-ativo` e `GET /evento-ativo/mapa?eventoId=...`, protegidos por `eventos:ver-ativo`; consulta de elegibilidade com janela inclusiva, soft delete e exclusão extensível para `Cancelado`/`Desabilitado`; conflito explícito quando há sobreposição; acesso específico ao layout por `assentos:consultar-mapa`; tela e navegação “Evento do Dia” para Funcionário e Administrador. A gestão genérica permanece sob `eventos:read`.
- **Integração de emissão:** o módulo CU04 não foi encontrado. A tela não cria rota presumida e mantém a emissão indisponível até existir integração.
- **Pendências:** T001 aguarda reconciliação formal da regra de unicidade no documento UC006.01; T017 (e2e com Funcionário/Administrador, 401/403 e negação da gestão genérica) ainda não foi executada. A regra de “hoje” segue o fuso local do processo até que o fuso de negócio seja definido.
- **Validação:** `@repo/utils` build e 22 testes passaram; backend typecheck/build e 28 testes focados passaram; frontend typecheck/build e 21 testes focados passaram. A verificação HTTP sem token retornou 401 em ambos os endpoints (porta local 3011). Não foi feito fluxo autenticado por falta de credenciais de teste.
| Evento excluído logicamente | Nunca aparece como ativo nem como próximo evento. |
| Nenhum evento ativo e nenhum próximo hoje | Mensagem FA1 e emissão desabilitada. |
| Evento de hoje antes da abertura | Mensagem FA2 com título e horário de abertura; emissão desabilitada. |
| Falha no repositório/rede | Erro registrado e mensagem de nova tentativa; não se apresenta como lista vazia. |
| Estado Cancelado/Desabilitado após implementação futura | Não aparece como ativo; a exclusão lógica continua sendo critério distinto. |
| Mais de uma janela aberta em datas diferentes | Nenhuma seleção silenciosa; seguir política explicitamente definida antes da implementação. |

## Estrutura prevista

```text
apps/backend/src/evento/
  application/
    ports/                         # porta de consulta operacional
    use-cases/                     # consultar evento ativo/próximo
  domain/                          # política central de elegibilidade
  infrastructure/
    adapters/                      # consulta TypeORM dedicada
  dto/                             # resposta operacional, se necessário
  evento.controller.ts             # endpoint dedicado ou controller específico
  evento.module.ts                 # registro dos providers

apps/frontend/src/app/
  app.routes.ts                    # rota sob eventos:ver-ativo
  core/components/sidebar/
    sidebar-menu.config.ts         # item Evento do Dia sob mesma permissão
  pages/eventos/
    evento-ativo-page.component.*  # experiência de leitura operacional
    evento-ativo.service.ts        # cliente do endpoint dedicado
```

Os nomes finais devem seguir os padrões e contratos concretos encontrados durante a implementação, sem duplicar adapters ou alterar o CRUD genérico além do necessário para preservar a separação de permissões.

## Requirement Mapping

| ID | Descrição | Planos | Evidência de implementação |
|---|---|---|---|
| RF006.05 | Administrador e Funcionário visualizam apenas o evento elegível cuja janela de emissão está aberta, excluindo cancelado, desabilitado e excluído. | 1.1, 1.2, 2.1, 2.2, 3.1, 3.2, 4.1, 4.2, 4.3 | Política/caso de uso e consulta no backend; endpoint protegido; rota, menu e página operacional; testes de regra e permissão. |
| UC006.05-R1 | Definição temporal e exclusões do evento ativo. | 1.1, 2.1, 4.1 | Testes de fronteira, política de elegibilidade e filtro do adaptador. |
| UC006.05-R2 | Acesso por Funcionário e Administrador; único cenário de Eventos para Funcionário. | 1.2, 2.2, 3.1, 4.2 | `@Operation('eventos:ver-ativo')`, matriz RBAC, guard da rota e testes 401/403/roles. |
| UC006.05-R3 | Tela operacional somente leitura; gestão geral permanece administrativa. | 1.2, 2.2, 3.1, 3.2, 4.2 | Separação entre endpoint/tela operacional e CRUD genérico, com testes de negação e ausência de mutações. |
| UC006.05-R4 | Evento retornado alimenta emissão e consulta do mapa. | 2.1, 2.2, 3.2, 4.2 | ID do evento nos atalhos e testes de integração com os contratos existentes, sem substituir guards dos módulos consumidores. |
| UC006.05-FA1 | Sem evento ativo: mensagem e emissão desabilitada. | 2.2, 3.2, 4.1 | Resposta vazia explícita e teste do estado vazio. |
| UC006.05-FA2 | Evento previsto hoje fora da janela: informar título e abertura prevista. | 2.1, 2.2, 3.2, 4.1 | Resultado do próximo evento e teste de exibição sem emissão habilitada. |
| UC006.05-FE1 | Falha de consulta: registrar e orientar nova tentativa. | 2.2, 3.2, 4.2 | Tratamento de erro técnico distinto do estado sem evento e teste de logging/UX. |

## Pendências antes da implementação

1. Reconciliar a regra de unicidade diária: UC006.01 v1.6 admite mais de um evento por dia com horários distintos, enquanto o código atual e a orientação do solicitante indicam um evento por data.
2. Definir política para janelas simultâneas de eventos com datas de início diferentes; a validação atual não limita duração, antecedência ou tolerância para impedir essa sobreposição.
3. Confirmar o fuso de negócio aplicável ao conceito de “hoje”, em especial ao selecionar o próximo evento de UC006.05-FA2.
4. Quando cancelamento/desabilitação forem implementados, conectar seus estados à política central de elegibilidade e adicionar testes, sem confundi-los com soft delete ou com o status temporal atual.


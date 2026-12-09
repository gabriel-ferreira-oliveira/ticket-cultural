# Ticket Cultural

Plataforma de gestão cultural do Teatro Municipal, com autenticação, administração de usuários e perfis e gerenciamento operacional de assentos.

O projeto é um monorepo com backend NestJS, frontend Angular e contratos compartilhados em TypeScript. O ambiente de desenvolvimento usa PostgreSQL; os testes automatizados também usam PostgreSQL, com o banco `ticket_cultural_test`.

## Sumário

- [Estado atual](#estado-atual)
- [Funcionalidades](#funcionalidades)
- [Módulos de exemplo](#módulos-de-exemplo)
- [Gerenciamento de assentos](#gerenciamento-de-assentos)
- [Arquitetura](#arquitetura)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Stack](#stack)
- [Pré-requisitos](#pré-requisitos)
- [Configuração do ambiente](#configuração-do-ambiente)
- [Como executar](#como-executar)
- [Acesso inicial](#acesso-inicial)
- [API](#api)
- [Banco de dados](#banco-de-dados)
- [Testes e quality gates](#testes-e-quality-gates)
- [Docker](#docker)
- [Documentação](#documentação)
- [Limites atuais e próximos passos](#limites-atuais-e-próximos-passos)
- [Convenções do projeto](#convenções-do-projeto)

## Estado atual

O núcleo do sistema está implementado e com os gates locais verdes:

- autenticação com JWT, cadastro, recuperação e redefinição de senha;
- perfis, funcionalidades e sincronização de roles;
- administração de usuários e perfis;
- módulos de exemplo de categorias e filmes, mantidos para demonstrar o CRUD genérico;
- gerenciamento de assentos do Teatro Municipal, incluindo cadastro unitário, cadastro em sequência, alteração, bloqueio, edição de bloqueio e desbloqueio;
- auditoria das operações de assento e bloqueio;
- painel de indicadores com ocupação, perfil demográfico, acessibilidade, retenção, filtros, comparação, detalhe de evento e relatório analítico;
- interface Angular com mapa e lista de assentos, filtros, responsividade, atalhos de teclado e feedback de ações;
- serviço de sugestão de assentos para reservas de até 5 ingressos (RF004.06/.07) e o módulo de Emissão de ingressos (RF004/CU04) integrado aos módulos reais de **Eventos** e **Espectadores**: API de emissão/reimpressão/cancelamento/troca, cadastro rápido com ViaCEP, telas de bilheteria, comprovante em 80 mm e testes;
- TV pública do saguão em `/tv`, com mapa 2D, vistas 3D, playlist, SSE e destaque transitório do guichê usando apenas o mapa e evento reais;
- guichê de demonstração em `/tv/guiche`, autenticado, que publica os casos D6, G18, H32 e o grupo G18/G19/G20 pela API real.

Os detalhes de arquitetura e pendências remanescentes estão descritos em [Limites atuais e próximos passos](#limites-atuais-e-próximos-passos).

## Funcionalidades

### Autenticação e acesso

- Login com e-mail e senha.
- Cadastro de usuário.
- Recuperação e redefinição de senha.
- JWT com expiração configurável.
- Guards de autenticação e autorização por role.
- Sessão com restauração do usuário a partir do token.
- Tela de acesso negado e tratamento de sessão expirada.

### Administração

- Usuários: cadastro, consulta, ativação, redefinição administrativa de senha e perfis.
- Perfis: CRUD, funcionalidades e sincronização do catálogo de roles.

### Módulos de exemplo

Os módulos de categorias e filmes permanecem no repositório como referências da arquitetura genérica de CRUD. Eles exercitam metadados, filtros, formulários dinâmicos, relacionamento N:N, editor de texto rico e mascaramento de dados.

Eles não fazem parte do escopo funcional do Ticket Cultural neste momento. A remoção definitiva depende de uma decisão de produto e de uma substituição da cobertura do CRUD genérico.

### Teatro

- Tela `/assentos` protegida pela role `assentos:read`.
- Modo somente leitura para usuários sem permissões de gestão.
- Mapa operacional e lista de assentos.
- Filtros por evento, identificação, tipo e situação.
- Cadastro de assento com identificação, tipo e marcação de preferencial.
- Cadastro em sequência com prévia e detecção de conflitos.
- Alteração com restrições por ingressos vinculados.
- Bloqueio por manutenção ou reserva.
- Edição de bloqueio e desbloqueio com confirmação.
- Sem remoção de assento. Um assento fora de operação deve ser bloqueado por manutenção.
- Interface alinhada à identidade SECULT (teal, papel quente e latão), com mapa, lista, filtros e diálogos no mesmo sistema visual do painel.

### TV pública do saguão

- Rota pública `/tv`, em tela cheia e sem login, fora do shell administrativo.
- Mapa 2D com palco à esquerda e a planta v4 na convenção da plateia (ESQUERDO embaixo, DIREITO em cima).
- Vistas Isométrica, Do palco, Lateral e Da plateia; com exatamente 1 assento na seleção atual, Vista da poltrona e Vista de trás.
- Playlist de 8 s por vista, transição ortográfica de 1,4 s, fade de 300 ms e respeito a `prefers-reduced-motion`.
- Assentos em seleção em amarelo, com anel e número; a legenda e o rodapé não dependem apenas de cor.
- Atualização por SSE (`snapshot`, `mapa`, `destaque` e `ping`), sem consulta periódica.
- Destaque do guichê em memória: até 5 assentos por usuário, até 4 guichês, TTL de 10 s renovado a cada 5 s; nada é gravado em banco ou auditoria e nenhum dado pessoal é publicado.
- Evento ativo real e ocupação real da emissão (os adaptadores demo `TV_DEMO` foram removidos do backend).
- Guichê auxiliar de teste `/tv/guiche`, protegido por `assentos:read`, que publica pela mesma API da tela de Emissão (`PUT /eventos/:eventoId/destaque`).
- Referência de geometria e checkpoints em `docs/assentos-docs/pacote-agente-manter-assento/` (local): `referencia-tv-checkpoints-plateia.json` e `referencia-tv-plateia.png`.
- Para rodar: backend e frontend em `http://localhost:4200` (ou `4300`, ambas aceitas no CORS); abrir `/tv`. Para publicar manualmente destaques de teste, entrar em `/tv/guiche` com um usuário que tenha `assentos:read`.

### Painel de indicadores

- Rota `/dashboard` protegida por `dashboard:read` e item de menu exclusivo do Administrador.
- Quatro visões: ocupação, perfil do público, acessibilidade e retenção.
- Filtros por período, categoria, faixa etária, localização e tipo de deficiência.
- Comparação de 2 a 5 eventos, categorias ou períodos.
- Detalhe de evento com capacidade, bloqueados, emitidos, válidos, ocupação e PcD.
- Relatório analítico determinístico, com parâmetros, eventos considerados e aviso de revisão humana.
- Configurações globais de período padrão e janela de retenção.
- Enquanto Eventos e Emissão não existem, o painel usa dados de demonstração pela porta de leitura (ADR-012).

## Gerenciamento de assentos

### Capacidade do teatro

O Teatro Municipal possui 390 lugares:

| Tipo | Quantidade | Observação |
|---|---:|---|
| Simples numerados | 370 | Fileiras A a K |
| Imprensa | 2 | `IMP1` e `IMP2`, fora do mapa fixo |
| Duplos | 10 | Assento mais largo |
| Espaço para cadeirante | 8 | Sem cadeira, contabilizado como lugar |

O mapa operacional exibe os 388 assentos fixos. `IMP1` e `IMP2` aparecem na lista e podem ser bloqueados, mas não fazem parte do mapa fixo.

### Regras principais

- A identificação é formada por fileira e número, como `A1` ou `C14`, e é única no teatro.
- `preferencial` é um atributo de localização, não um tipo de assento.
- O tipo e a identificação só podem ser alterados quando não há ingresso que impeça a mudança.
- Um bloqueio de manutenção pode valer para todos os eventos ou para um evento específico.
- Um bloqueio de reserva exige um evento específico.
- Não pode haver dois bloqueios ativos sobrepostos no mesmo assento.
- O desbloqueio manual só é permitido antes do início do evento aplicável.
- Toda operação de cadastro, alteração, bloqueio, edição e desbloqueio gera auditoria.

### Mapa e interface

- Composição baseada no preview de referência da feature, com cartão de filtros, cartão do mapa, resumo lateral e título da página.
- Mapa em planta 2D com palco à esquerda, fileiras A a K como colunas e os setores ESQUERDO, CENTRAL e DIREITO como três blocos em arcos concêntricos.
- Assentos com número visível, tags de fileira, almofada e encosto. Os assentos duplos ocupam dois slots no comprimento e mantêm a largura de um assento comum.
- Abas Mapa e Lista.
- Zoom com controles de diminuir, aumentar e ajustar.
- Botão Girar e atalho `R` para rotacionar a planta em passos de 90 graus, mantendo tags, números e ícones legíveis.
- Legenda com estados e tipos de assento.
- Seleção por clique, Shift mais clique, rótulo da fileira e teclado.
- Tooltip com fileira, número e situação.
- Barra flutuante de ações para os assentos selecionados.
- Cadastro e bloqueio em modais, sem uso de `confirm()` ou `alert()`.

### Planta de assentos v4

A planta operacional foi substituída pela linguagem visual do preview v4. A mudança é apenas de apresentação: os mesmos 388 assentos fixos, identificadores, tipos, bloqueios e vínculos com ingressos são preservados.

- A geometria segue a referência `docs/assentos-docs/preview/assento-referencia/` e é validada contra `referencia-coords.json` para os 388 assentos, com tolerância de 0,5 unidade e 0,1 grau.
- A posição horizontal de cada fileira segue um arco: `x = -790 + √(r² - dy²)`, com `r = 1100 + 28 * indiceDaFileira` e `YC = 470`.
- A rotação individual de cada poltrona segue `asin(dy / r)` em graus. A poltrona gira com o arco e com a planta; apenas o texto do número é contra-rotacionado para permanecer reto.
- O palco fica à esquerda. Pela convenção da plateia, o bloco ESQUERDO fica embaixo, o CENTRAL no meio e o DIREITO em cima.
- As tags aparecem no topo (`y = 12`), na base (`y = 940`) e coladas no primeiro assento do bloco central. A linha do topo foi deslocada de 22 para 12 porque, após o espelhamento, o assento C26 ocupa o topo e encostava na etiqueta C. As etiquetas do central ficam escalonadas de propósito, acompanhando o arco de cada fileira.
- O rótulo de cada assento é o número do registro. O `span` 2 do duplo serve só para a geometria; ele não soma `n + 1` ao rótulo. O ícone de cadeirante é o mesmo do mapa v3 e ocupa o lugar do número nesses assentos.
- Os assentos duplos têm a largura de um assento comum e altura de dois slots menos a folga, `2 * 20 - 5 = 35`. Eles não invadem a fileira vizinha.
- A tecla `R` e o botão Girar alternam a orientação da planta entre 0, 90, 180 e 270 graus.
- O alinhamento provisório encosta o bloco superior no corredor pelo fim, centraliza o bloco central e encosta o inferior no corredor pelo início. A borda externa fica irregular até a confirmação da planta oficial.
- O mapa anterior permanece acessível por `/assentos?mapa=v3` apenas para comparação durante a validação. A planta v4 é o padrão.

## Emissão de ingressos

A emissão está implementada na branch `feature/ingresso`, com a especificação [`specs/ingresso.md`](specs/ingresso.md) e o plano [`specs/plan/ingresso-plan.md`](specs/plan/ingresso-plan.md). O fluxo no frontend é: **Bilheteria → Emitir ingresso** → selecionar evento → buscar/cadastrar espectador e dependentes → escolher assentos no mapa → concluir reserva → comprovante em 80 mm.

Backend:

- contratos compartilhados em `packages/utils/src/contracts/ingressos.ts`;
- `BaseEntityInt` para as PKs `SERIAL`;
- tabelas `ingressos`, `ingressos_dependentes` e `ingressos_assentos`, com migration e índices únicos parciais;
- `EventoPort` ligado ao módulo real de Eventos e `EspectadorPort` ligado ao módulo real de Espectadores (`EspectadorIngressoAdapter`), com endpoints reais `/ingressos/espectadores` protegidos por `ingressos:emitir`;
- `POST /ingressos` com reserva atômica, `FOR SHARE`, limite de 5 assentos, elegibilidade duplo/cadeirante, número sequencial e auditoria;
- `POST /ingressos/:id/reimprimir`, `POST /ingressos/:id/cancelar`, `POST /ingressos/:id/trocar-assento` e `GET /ingressos/:id/comprovante`;
- listagem somente leitura pelo CRUD genérico (`PATCH`/`DELETE` respondem 405);
- testes unitários, de schema, de controller e de integração com PostgreSQL real.

Frontend:

- `/ingressos`: listagem com filtros, reimpressão, cancelamento e troca;
- `/ingressos/emitir`: emissão com busca de espectador, cadastro rápido, dependentes, sugestão automática de assentos, troca manual da seleção e botão **Usar sugestão**;
- `/ingressos/:id/trocar-assento`: troca do grupo inteiro com comparação dos assentos;
- `/ingressos/:id/comprovante`: comprovante em 80 mm com impressão automática via `?imprimir=1`;
- `MapaSelecaoAssentosComponent` compartilhado entre gestão, emissão e troca, com Shift+clique, seleção por fileira, `Esc`, `R`, zoom e limite de seleção.

O serviço puro de sugestão continua em `apps/frontend/src/app/core/ingressos/sugestao-ingressos.ts`:

- sugere um grupo de N assentos e calcula a janela do arraste;
- limite de 5 assentos por reserva de um único titular, incluindo dependentes;
- a sugestão automática só usa assentos livres, simples e não preferenciais; duplo, cadeirante e preferencial são manuais e só com N = 1;
- a escolha é determinística, sem IA, pela fileira mais próxima do palco, distância ao eixo, bloco e primeiro número;
- a referência numérica da orientação da plateia está em `referencia-ingressos-casos-plateia.json` no pacote de documentação local.

A integração com Eventos, Espectadores (incluindo IDs inteiros, necessidade `FISICA` e cadastro rápido com e-mail obrigatório) e preenchimento automático de CEP via ViaCEP está concluída.

## Arquitetura

O backend segue arquitetura hexagonal nas features refatoradas:

```text
Controller HTTP
  -> caso de uso
    -> porta
      <- adapter de infraestrutura
```

- `domain`: regras puras, sem dependência de NestJS, TypeORM ou Express.
- `application`: casos de uso e portas.
- `infrastructure`: adapters de persistência, HTTP, layout, seed e integrações.
- `<modulo>.module.ts`: composition root que liga portas e adapters.

O CRUD genérico é um adapter compartilhado de infraestrutura. Regras específicas permanecem nos módulos de cada recurso. A feature de assentos usa casos de uso próprios, transações com `AsyncLocalStorage`, bloqueio com `FOR UPDATE` e auditoria compartilhada.

No frontend, a aplicação usa componentes standalone, signals, Reactive Forms e change detection `OnPush`. A feature de assentos é dividida em página, mapa e resumo, além dos modais de cadastro, sequência, bloqueio e desbloqueio.

## Estrutura do repositório

```text
apps/
  backend/                 API REST em NestJS 11
    src/
      auth/                autenticação, JWT, guards e roles
      users/               usuários
      perfis/              perfis e funcionalidades
      categorias/          módulo de exemplo do CRUD genérico
      filmes/              módulo de exemplo do CRUD genérico
      assentos/            domínio, casos de uso, HTTP e persistência de assentos
      ingressos/           emissão, reimpressão, cancelamento e troca de assento
      dashboard/           painel de indicadores, filtros, comparação e relatório
      common/              CRUD compartilhado, auditoria, filtros e transações
      database/            migrations, seeds e configuração do banco
      mailer/              envio e simulação de e-mails
  frontend/                SPA Angular 21
    src/app/
      core/                autenticação, guards, interceptors e layout
      pages/               login, administração, módulos de exemplo, assentos e painel
      shared/              componentes de UI, CRUD e layout
packages/
  utils/                   contratos, DTOs, enums e roles compartilhados
  eslint-config/           configuração de lint
  typescript-config/       configuração de TypeScript
specs/                     especificações e planos
docs/                      ADRs, migrações e documentação de apoio
scripts/                   automação
.agents/                   skills e regras para agentes
AGENT.md                   governança para agentes de IA
```

## Stack

- Monorepo: pnpm workspaces e Turborepo.
- Backend: NestJS 11, TypeScript, TypeORM, Passport JWT, Bcrypt e Nodemailer.
- Banco de desenvolvimento e produção: PostgreSQL 16.
- Banco dos testes automatizados: PostgreSQL 16, banco `ticket_cultural_test`.
- Frontend: Angular 21, standalone components, signals, Reactive Forms, Tailwind CSS 4 e Angular CDK.
- Testes: Jest no backend, Vitest com TestBed no frontend.
- Documentação de API: Swagger.

## Pré-requisitos

- Node.js LTS. O projeto foi validado com Node 24.
- pnpm 9 ou superior.
- PostgreSQL 16 para desenvolvimento e produção.
- Docker e Docker Compose, opcionais, para o ambiente de produção.

## Configuração do ambiente

### 1. Instalar dependências

```bash
pnpm install
```

### 2. Criar o arquivo de ambiente

```bash
cp apps/backend/.env.example apps/backend/.env
```

No PowerShell:

```powershell
Copy-Item apps/backend/.env.example apps/backend/.env
```

Configurações mínimas para desenvolvimento:

```env
PORT=3000
FRONTEND_URL=http://localhost:4200
CORS_ORIGIN=http://localhost:4200

DB_HOST=127.0.0.1
DB_PORT=5433
DB_USER=postgres
DB_PASSWORD=
DB_NAME=ticket_cultural
DB_NAME_TEST=ticket_cultural_test

JWT_SECRET=troque-por-uma-chave-forte
JWT_EXPIRES_IN=1h

ADMIN_EMAIL=admin@ueg.br
ADMIN_PASSWORD=Admin@12345

EMAIL_DISABLED=true
```

`JWT_SECRET` é obrigatória. Em produção, `ADMIN_PASSWORD` também é obrigatória e os dois valores devem ser fortes.

### 3. Criar os bancos PostgreSQL

```bash
createdb -h 127.0.0.1 -p 5433 -U postgres ticket_cultural
createdb -h 127.0.0.1 -p 5433 -U postgres ticket_cultural_test
```

A porta `5433` é o padrão do PostgreSQL portátil de desenvolvimento. No Docker Compose, o PostgreSQL usa `5432` dentro da rede interna.

### 4. Migrations e seed

As migrations são executadas automaticamente no boot do backend. Para executar manualmente:

```bash
pnpm --filter backend migration:run:postgres
```

O seed cria, de forma idempotente:

- o catálogo de roles;
- o perfil Administrador;
- o usuário administrador inicial;
- os 390 assentos do teatro descritos no layout versionado.

## Como executar

Na raiz do repositório:

```bash
pnpm dev
```

Serviços locais:

| Serviço | URL |
|---|---|
| Frontend | `http://localhost:4200` |
| API | `http://localhost:3000` |
| Swagger | `http://localhost:3000/api/docs` |

Para executar apenas uma aplicação:

```bash
pnpm --filter backend dev
pnpm --filter frontend dev
```

Se alguma tela não abrir ou houver comportamento inconsistente por cache antigo (Angular, Turborepo ou builds em `dist`), limpe os caches e suba novamente:

```bash
pnpm clean        # remove .turbo, apps/frontend/.angular e diretórios dist
pnpm dev:clean    # limpa caches, recompila @repo/utils e sobe backend + frontend
```

## Início rápido (passo a passo)

### 1. Pré-requisitos

- Node.js 24 LTS
- pnpm 9+
- PostgreSQL 16
- Git

### 2. Criar os bancos

Crie o banco de desenvolvimento e o banco de testes:

```bash
createdb -h 127.0.0.1 -p 5432 -U postgres ticket_cultural
createdb -h 127.0.0.1 -p 5432 -U postgres ticket_cultural_test
```

No PostgreSQL portátil usado neste projeto, a porta costuma ser `5433`:

```bash
createdb -h 127.0.0.1 -p 5433 -U postgres ticket_cultural
createdb -h 127.0.0.1 -p 5433 -U postgres ticket_cultural_test
```

O banco de testes precisa ter `test` no nome. As migrations são executadas automaticamente quando o backend inicia; o seed cria o administrador e os 390 assentos.

### 3. Configurar o backend

```bash
cp apps/backend/.env.example apps/backend/.env
```

No PowerShell:

```powershell
Copy-Item apps/backend/.env.example apps/backend/.env
```

Preencha `apps/backend/.env` com os valores do seu ambiente:

| Variável | Obrigatória | Uso |
|---|---|---|
| `PORT` | sim | Porta da API (padrão `3000`) |
| `DB_HOST` | sim | Host do PostgreSQL |
| `DB_PORT` | sim | Porta do PostgreSQL (`5432` no Docker, `5433` no portátil local) |
| `DB_USER` | sim | Usuário do PostgreSQL |
| `DB_PASSWORD` | sim | Senha do PostgreSQL (pode ser vazia no local) |
| `DB_NAME` | sim | Banco de desenvolvimento |
| `DB_NAME_TEST` | sim | Banco de testes; precisa conter `test` no nome |
| `JWT_SECRET` | sim | Chave usada para assinar os tokens JWT |
| `JWT_EXPIRES_IN` | não | Expiração do token (ex.: `1h`) |
| `FRONTEND_URL` | sim | URL usada nos links de recuperação de senha |
| `CORS_ORIGIN` | sim | Origens permitidas, separadas por vírgula |
| `ADMIN_EMAIL` | sim | E-mail do administrador criado pelo seed |
| `ADMIN_PASSWORD` | sim | Senha inicial do administrador; deve atender à política de senha |
| `ADMIN_NOME` | sim | Nome do administrador |
| `ADMIN_CPF` | sim | CPF do administrador |
| `ADMIN_DATA_NASCIMENTO` | sim | Data de nascimento (`AAAA-MM-DD`) |
| `ADMIN_TELEFONE` | sim | Telefone do administrador |
| `ADMIN_CEP` | sim | CEP do administrador |
| `ADMIN_ENDERECO` | sim | Endereço do administrador |
| `ADMIN_BAIRRO` | sim | Bairro do administrador |
| `EMAIL_DISABLED` | não | `true` grava e-mails simulados em arquivo em vez de enviar SMTP |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | não | Necessárias apenas com `EMAIL_DISABLED=false` |

O frontend usa a URL da API definida em `apps/frontend/src/environments/environment.ts` (`http://localhost:3000` por padrão).

### 4. Instalar dependências e preparar os contratos

```bash
pnpm install
pnpm --filter @repo/utils build
```

O build do `@repo/utils` é importante: backend e frontend resolvem os contratos por `dist`. Se os contratos mudarem, repita esse comando e reinicie o frontend.

### 5. Subir backend e frontend

Na raiz do repositório:

```bash
pnpm dev
```

Ou, em terminais separados:

```bash
pnpm --filter backend dev
pnpm --filter frontend dev
```

Serviços:

| Serviço | URL |
|---|---|
| Frontend | `http://localhost:4200` |
| API | `http://localhost:3000` |
| Swagger | `http://localhost:3000/api/docs` |

Use `localhost` no navegador, não `127.0.0.1`, porque o CORS padrão libera `http://localhost:4200`.

### 6. Primeiro acesso

Entre com o e-mail e a senha definidos em `ADMIN_EMAIL` e `ADMIN_PASSWORD`. O seed padrão de exemplo usa:

```text
E-mail: admin@ueg.br
Senha: Admin@12345
```

Se o seed usar outro valor, vale o que estiver no `.env`.

### 7. Criar o primeiro evento

Depois do merge do módulo de Eventos, a emissão não usa mais evento demo. Para testar a bilheteria:

1. Entre como administrador.
2. Abra **Eventos → Novo evento**.
3. Cadastre um evento com início futuro e uma antecedência de emissão compatível. A janela de emissão abre `antecedencia_emissao_hora` horas antes do início. Para testar imediatamente, use uma antecedência igual ou ligeiramente menor que as horas até o início (por exemplo, início em 48h e antecedência 48); a janela abre na hora.
4. Abra **Bilheteria → Emitir ingresso**. O evento com janela aberta aparece no seletor.
5. Para a TV, abra `/tv`; o evento ativo vem do módulo real.

### 8. Executar testes

```bash
pnpm --filter frontend test
pnpm --filter backend test
pnpm typecheck
pnpm build
```

Para os testes de integração com PostgreSQL real:

```bash
pnpm --filter backend test:postgres
```

## Acesso inicial

O seed de desenvolvimento cria o administrador com os valores definidos em `ADMIN_EMAIL` e `ADMIN_PASSWORD`:

| Campo | Valor padrão |
|---|---|
| E-mail | `admin@ueg.br` |
| Senha | `Admin@12345` |
| Perfil | Administrador |

A senha inicial precisa ter pelo menos 8 caracteres, com maiúscula, minúscula, número e símbolo. No primeiro login, o sistema redireciona para a tela de troca de senha antes de liberar o restante do sistema.

Altere a senha e o `JWT_SECRET` antes de qualquer publicação.

## API

A documentação interativa fica em `/api/docs`. As rotas principais são:

| Método | Rota | Uso |
|---|---|---|
| POST | `/auth/login` | Login |
| POST | `/auth/register` | Cadastro |
| POST | `/auth/forgot-password` | Solicitação de recuperação |
| POST | `/auth/reset-password` | Redefinição de senha |
| GET | `/auth/me/roles` | Roles efetivas do usuário |
| GET, POST, PATCH | `/users` | Administração de usuários |
| GET, POST, PATCH | `/perfis` | Perfis e funcionalidades |
| GET, POST, PATCH | `/categorias` | Categorias |
| GET, POST, PATCH | `/filmes` | Filmes |
| POST | `/assentos` | Cadastro unitário |
| POST | `/assentos/lotes/previa` | Prévia do cadastro em sequência |
| POST | `/assentos/lotes` | Cadastro em sequência |
| GET | `/assentos` | Lista e filtros de assentos |
| GET | `/assentos/layout` | Layout fixo do teatro |
| GET | `/assentos/:id` | Detalhe do assento |
| PATCH | `/assentos/:id` | Alteração do assento |
| POST | `/bloqueios` | Bloqueio de assentos |
| GET | `/bloqueios` | Lista de bloqueios |
| GET | `/bloqueios/:id` | Detalhe do bloqueio |
| PATCH | `/bloqueios/:id` | Edição do bloqueio |
| POST | `/bloqueios/desbloqueio` | Desbloqueio de assentos |
| GET | `/eventos/:eventoId/mapa` | Mapa operacional por evento |
| GET, POST, PATCH, DELETE | `/eventos` | Gestão de eventos |
| GET | `/evento-ativo` | Evento ativo/próximo para a bilheteria |
| GET | `/evento-ativo/mapa` | Mapa do evento ativo |
| GET | `/ingressos/eventos/disponiveis` | Eventos com janela de emissão aberta |
| GET | `/ingressos/eventos/:id` | Detalhe do evento vinculado ao ingresso |
| GET, POST | `/ingressos/espectadores` | Busca e cadastro rápido de espectador na bilheteria |
| GET | `/ingressos/espectadores/:id` | Detalhe do espectador na bilheteria |
| POST | `/ingressos/espectadores/:id/dependentes` | Inclusão rápida de dependente na bilheteria |
| GET | `/publico/tv` | Snapshot público da TV |
| GET | `/publico/tv/stream` | Stream SSE da TV |
| PUT | `/eventos/:eventoId/destaque` | Publica o destaque do guichê |
| DELETE | `/eventos/:eventoId/destaque` | Limpa o destaque do guichê |

As rotas `/categorias` e `/filmes` pertencem aos módulos de exemplo. Elas continuam disponíveis para estudo e demonstração da arquitetura genérica, mas não representam o escopo funcional principal do Ticket Cultural.

As rotas `/ingressos/eventos/*` e `/ingressos/espectadores/*` usam os módulos reais de Eventos e Espectadores (os endpoints `/ingressos/demo/*` foram removidos). As rotas de bilheteria (`GET/POST /ingressos`, `POST /ingressos/:id/reimprimir`, `/cancelar`, `/trocar-assento` e `GET /ingressos/:id/comprovante`) estão disponíveis; `PATCH` e `DELETE /ingressos/:id` respondem 405.

Não existe `DELETE /assentos/:id`.

Roles da feature de assentos:

| Role | Permissão |
|---|---|
| `assentos:read` | Ver mapa, lista e detalhes |
| `assentos:create` | Cadastrar assento ou lote |
| `assentos:update` | Alterar assento |
| `bloqueios:create` | Bloquear assentos |
| `bloqueios:read` | Consultar bloqueios |
| `bloqueios:update` | Editar bloqueio |
| `bloqueios:unlock` | Desbloquear assentos |

Roles da emissão: `ingressos:read` (alias de leitura), `ingressos:emitir`, `ingressos:reimprimir`, `ingressos:cancelar` e `ingressos:trocar-assento`.

## Banco de dados

O runtime e os testes automatizados usam PostgreSQL. O banco de teste é configurado por `DB_NAME_TEST` e deve conter `test` no nome.

| Comando | Descrição |
|---|---|
| `pnpm db:seed:demo` | Popula o banco local com `scripts/dados-ficticios.sql` (apenas desenvolvimento) |
| `pnpm clean` | Remove caches locais (`.turbo`, `apps/frontend/.angular` e pastas `dist`) |
| `pnpm dev:clean` | Limpa caches, recompila `@repo/utils` e inicia backend e frontend |
| `pnpm --filter backend migration:run:postgres` | Executa migrations PostgreSQL |
| `pnpm --filter backend migration:revert:postgres` | Reverte a última migration PostgreSQL |
| `pnpm --filter backend test` | Executa a suíte completa contra PostgreSQL |

O teste de concorrência de assentos requer PostgreSQL real:

```bash
POSTGRES_TEST=1 DB_HOST=127.0.0.1 DB_PORT=5433 DB_USER=postgres DB_NAME_TEST=ticket_cultural_test \
  pnpm --filter backend test:postgres
```

No PowerShell:

```powershell
$env:POSTGRES_TEST='1'
$env:DB_HOST='127.0.0.1'
$env:DB_PORT='5433'
$env:DB_USER='postgres'
$env:DB_NAME_TEST='ticket_cultural_test'
pnpm --filter backend test:postgres
```

## Testes e quality gates

Comandos principais:

| Comando | Descrição |
|---|---|
| `pnpm test` | Executa as suítes do monorepo |
| `pnpm typecheck` | Verifica a tipagem de todos os pacotes |
| `pnpm build` | Compila backend e frontend |
| `pnpm lint` | Executa o lint do workspace |
| `pnpm --filter frontend test` | Executa Vitest no frontend |
| `pnpm --filter backend test` | Executa Jest no backend |
| `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | Lint estrito do backend, sem correção automática |

Estado da última execução local, em 05/12/2026:

| Gate | Resultado |
|---|---|
| Typecheck | 4 tarefas concluídas |
| Lint estrito do backend | Sem erros |
| Frontend | 50 suítes e 242 testes |
| Backend | 94 suítes e 506 testes, com 1 suíte e 1 teste ignorados por exigirem PostgreSQL real |
| Utils | 4 suítes e 24 testes |
| Concorrência PostgreSQL | 1 teste aprovado |
| Build | 3 tarefas concluídas |

Na `master` após a integração de Eventos, Espectadores e remoção dos adaptadores demo de ingresso/TV (08/12/2026), a suíte completa do backend com `POSTGRES_TEST=1` tem **141 suítes e 708 testes**: 140 suítes e 706 testes aprovados, com 2 falhas pré-existentes em `auth-characterization.integration.spec.ts` (`USUARIO_NAO_ENCONTRADO` em vez de `RESOURCE_NOT_FOUND` e o matcher do `access_token`), fora do escopo da integração. O `@repo/utils` tem **5 suítes e 30 testes** aprovados. O frontend tem **67 suítes e 322 testes** aprovados, incluindo emissão com ViaCEP, serviço real de espectadores, nova tela de login e logo animada. Os testes de PostgreSQL (`test:postgres`: 4 suítes e 10 testes) e `pnpm build` (3 pacotes) passam.

O projeto proíbe `any` no TypeScript e exige testes para novas funcionalidades e correções.

## Docker

O ambiente de produção usa Docker Compose com PostgreSQL, backend e frontend. Apenas o frontend é publicado no host; o backend e o banco ficam na rede interna.

1. Crie o arquivo de ambiente:

```bash
cp .env.docker.example .env
```

2. Ajuste os valores de `APP_NAME`, `FRONTEND_PORT`, `JWT_SECRET`, `ADMIN_PASSWORD`, `FRONTEND_URL`, `CORS_ORIGIN`, `DB_USER`, `DB_PASSWORD` e `DB_NAME`.

3. Construa e inicie os containers:

```bash
docker compose up -d --build
```

4. Verifique o estado:

```bash
docker compose ps
docker compose logs -f
```

O frontend é servido pelo Nginx na porta definida em `FRONTEND_PORT`. O proxy encaminha `/api/*` para o backend e atende a SPA nas demais rotas.

## Documentação

- `AGENT.md`: governança para agentes de IA.
- `docs/adr/README.md`: decisões arquiteturais.
- `docs/refactor/progresso-hexagonal.md`: balanço da migração hexagonal.
- `docs/refactor/inventario-rotas.md`: inventário dos contratos HTTP.
- `docs/migrations.md`: migrações do banco.
- `docs/novo-crud.md`: guia para criar novos recursos com o CRUD compartilhado.
- `specs/arquitetura.md`: arquitetura geral do sistema.
- `specs/design-system.md`: padrões visuais e componentes.
- `specs/assentos.md` e `specs/plan/assentos-plan.md`: especificação, plano e pendências da feature de assentos, mantidos localmente.
- `specs/ingresso.md` e `specs/plan/ingresso-plan.md`: especificação e plano da emissão de ingressos, na branch `feature/ingresso`.
- `specs/tv-publica.md` e `specs/plan/tv-publica-plan.md`: especificação e plano da TV pública.
- `docs/assentos-docs/`: preview e guia de design da feature de assentos, mantidos localmente.
- `ticket-cultural-kb/docs/`: requisitos, casos de uso, pendências e planos canônicos do projeto, mantidos fora deste repositório.

Os documentos marcados como locais não fazem parte do versionamento por decisão do projeto.

## Limites atuais e próximos passos

- A tela de assentos usa o módulo real de Eventos para montar o seletor de evento ativo/próximo e a situação do mapa.
- Emissão integrada aos módulos reais de Eventos e Espectadores (sem adaptadores demo no backend), com cadastro rápido via ViaCEP, telas de bilheteria, troca e comprovante 80 mm.
- O painel de indicadores usa dados de demonstração determinísticos até a troca pelo adapter real do painel (ADR-012).
- A validação manual do painel foi feita com Administrador. O teste com Funcionário e o e2e autenticado completo ainda estão pendentes.
- A identidade visual foi unificada na paleta azul com tipografia `Figtree` (logo animada em `Montserrat 800`), substituindo o teal SECULT anterior. A exportação do relatório do painel em PDF está fora da v1.
- Ocupação e marcação de assentos com ingresso emitido usam o adapter real da Emissão e o evento real do módulo de Eventos.
- O seed cria todos os assentos com `preferencial=false`. Uma lista oficial de assentos preferenciais ainda não foi fornecida.
- A TV pública (`/tv`) usa somente o evento ativo e o mapa real (o adaptador demo `TV_DEMO` foi removido do backend; no frontend restam apenas o ciclo opcional `?demo=1` e a tela auxiliar `/tv/guiche` para testes manuais de destaque).
- A tela de reserva/emissão está implementada em `/ingressos/emitir`, usando dados reais de Eventos, Espectadores, CEP automático (ViaCEP) e Ingressos com `FOR SHARE` e publicação no mapa/TV.
- O layout foi validado contra o preview da feature. A conferência final com a planta física oficial do teatro ainda pode ser necessária.
- O preview desenha 327 assentos, enquanto o mapa operacional mantém os 388 assentos fixos. A diferença está registrada na documentação local.
- A barra de seleção tem as ações Bloquear e Limpar. A ação secundária Bloquear com detalhes do preview não foi criada para não duplicar o fluxo detalhado já existente no modal.
- Arrastar para selecionar vários assentos e desfazer com `Ctrl+Z` não foram implementados. Estão disponíveis clique, Shift mais clique, seleção por fileira, navegação por teclado e `Esc`.
- Filmes e categorias continuam como módulos de exemplo do CRUD genérico. A remoção definitiva fica para uma limpeza futura, depois que outro recurso assumir a cobertura didática e a decisão de produto for registrada.

## Convenções do projeto

- Texto de interface em português do Brasil.
- Nomes de código, roles e códigos de erro em inglês.
- Identificadores de assento sem zero à esquerda, como `A1`.
- Sem uso de `any` no TypeScript.
- Toda alteração deve manter typecheck, lint, testes e build verdes.
- Operações de escrita de assentos devem ser atômicas.
- Não usar `confirm()`, `alert()` ou `prompt()` para confirmações da interface.
- Não criar remoção de assento. O bloqueio de manutenção é o mecanismo previsto.
- Documentação técnica versionada em `docs/` e `specs/`; documentos locais da feature não são commitados.
- Toda implementação deve usar as skills do repositório (`.agents/skills`), em especial `generic-crud-usecase` para novos módulos CRUD, `nestjs-best-practices` no backend e `documentation-and-adrs` para documentação.

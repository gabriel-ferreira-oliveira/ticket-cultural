# Monorepo UEG2 — Autenticação e Gestão de Usuários (Starter/Stub Project)

Este repositório serve como um **projeto base (starter/stub project)** moderno e estruturado para o portal acadêmico da UEG, integrando as camadas de **Autenticação Segura** e **Gestão Administrativa** de ponta a ponta. A arquitetura foi concebida sob os pilares de alto desempenho, reatividade baseada em Signals e testes rigorosos (TDD).

O backend passou por uma **refatoração incremental para arquitetura hexagonal** (portas e adapters), preservando rotas, DTOs, status HTTP, payloads e regras de negócio. O balanço final está em [docs/refactor/progresso-hexagonal.md](docs/refactor/progresso-hexagonal.md).

---

## 📌 Como Usar como Stub/Starter Project

Para utilizar este projeto como ponto de partida para um novo repositório:

### Passo 1: Clonar o Repositório Base
Clone o repositório especificando a branch desejada e a pasta destino do seu novo projeto:
```bash
git clone -b clean-project-AI-workflow --single-branch https://github.com/GuilianoRangel/UEG-CET-PROGWEB1-20261-monorepo-ueg.git meu-novo-projeto
cd meu-novo-projeto
```

### Passo 2: Inicializar o seu Próprio Repositório Git
Você tem duas opções dependendo de como deseja gerenciar o histórico:

#### Opção A: Começar um Histórico Limpo (Recomendado)
Se deseja remover o histórico de commits deste template e iniciar do zero:
```bash
# Remove a pasta .git existente
rm -rf .git

# Inicializa um novo repositório
git init

# Adiciona todos os arquivos do stub
git add .
git commit -m "chore: initial commit from stub template"

# Conecta ao seu novo repositório remoto
git remote add origin <URL_DO_SEU_NOVO_REPOSITORIO>
git branch -M main
git push -u origin main
```

#### Opção B: Manter o Histórico e Rastrear Atualizações (Recomendado)
Se você deseja manter o histórico do template para poder puxar futuras atualizações e melhorias deste stub utilizando comandos de merge:

```bash
# 1. Renomeie a branch atual do template local para 'template-base' (servirá para rastrear atualizações)
git branch -m clean-project-AI-workflow template-base

# 2. Crie e acesse a sua branch principal de desenvolvimento (ex: main)
git checkout -b main

# 3. Remova o remote 'origin' antigo (aponta para o stub) e adicione o seu novo repositório
git remote remove origin
git remote add origin <URL_DO_SEU_NOVO_REPOSITORIO>

# 4. Adicione o repositório original do stub como 'upstream' para receber atualizações futuras
git remote add upstream https://github.com/GuilianoRangel/UEG-CET-PROGWEB1-20261-monorepo-ueg.git

# 5. Envie ambas as branches para o seu novo repositório
git push -u origin main
git push -u origin template-base
```

Dessa forma, você poderá utilizar o script automatizado `scripts/update-template.sh` para puxar atualizações futuras do stub diretamente para a sua branch de trabalho. Veja mais detalhes no guia [docs/template-update.md](docs/template-update.md).

---


## 🛠️ Stack Tecnológico

O ecossistema do monorepo é construído com as seguintes tecnologias de ponta:

* **Gerenciamento de Monorepo**: `pnpm workspaces` + **Turborepo** (orquestração rápida de tarefas e cache)
* **Backend**: **NestJS 11** (TypeScript, PostgreSQL com TypeORM, Passport JWT, Bcrypt, Nodemailer)
* **Frontend**: **Angular 21** (Standalone Components, **TailwindCSS v4**, **Signals** e **computed** signals)
* **Testes (TDD)**: **Jest** (Backend) e **Vitest** (Frontend com TestBed)

---

## 🏛️ Arquitetura do Backend (Hexagonal)

O backend foi migrado de forma incremental para um layout hexagonal dentro do NestJS, sem alterar o produto nem os contratos HTTP. A regra de dependência é:

```text
Controller (HTTP)
  -> Caso de uso (application)
    -> Porta (interface)
      <- Adapter (infrastructure)
```

- **`domain/`**: entidades e regras puras, sem NestJS, TypeORM ou Express.
- **`application/`**: casos de uso e portas; não importa adapters concretos.
- **`infrastructure/`**: adapters de persistência, HTTP, e-mail e cache.
- **`<modulo>.module.ts`**: composition root que liga portas a adapters.

| Área | Fronteira atual |
|---|---|
| Login, recuperação, reset administrativo, ativação e roles | Casos de uso em `application`, com portas e adapters |
| Catálogo e sincronização de roles | `ConsultarCatalogoRoles` e `SincronizarCatalogoRoles` em `application` |
| CRUD genérico — leitura | `ConsultarCrud`, com portas de repositório, permissões e máscara |
| CRUD genérico — escrita | `ExecutarEscritaCrud` atrás de `CrudEscritaPort`; o motor TypeORM/hooks permanece no adapter `CrudService` ([ADR-005](docs/adr/005-crud-generico-como-adapter.md)) |
| Frontend Angular | Fora do escopo da refatoração hexagonal |

O CRUD genérico é um **adapter compartilhado de infraestrutura**, não um modelo de domínio. Seus hooks e validadores específicos continuam nos services de cada recurso (`users`, `perfis`, `categorias`, `filmes`), pois são regras dos casos de uso do Ticket Cultural. Rotas, DTOs, status, mensagens de erro e comportamento observável foram preservados ([ADR-002](docs/adr/002-preservacao-de-contratos.md)).

---

## 📁 Estrutura do Projeto

O repositório adota a estrutura padrão de workspaces:

```text
├── apps/
│   ├── backend/                 # API REST modular em NestJS 11
│   │   └── src/
│   │       ├── auth/            # domain, application e infrastructure
│   │       ├── users/           # domain, application e infrastructure
│   │       ├── perfis/          # catálogo/sync de roles e CRUD
│   │       ├── categorias/      # CRUD simples via adapter
│   │       ├── filmes/          # CRUD simples via adapter
│   │       ├── common/crud/     # portas, casos de uso e adapters do CRUD
│   │       ├── database/        # migrations e seed
│   │       └── mailer/
│   └── frontend/                # SPA Angular 21
├── packages/                    # Pacotes e configurações compartilhados
│   ├── eslint-config/
│   ├── typescript-config/
│   └── utils/
├── specs/                       # Especificações técnicas e planos
├── docs/
│   ├── adr/                     # Decisões arquiteturais (ADR-001 a ADR-006)
│   ├── refactor/                # Baseline, fases e progresso da migração
│   ├── migrations.md
│   ├── novo-crud.md
│   ├── smtp-config.md
│   └── template-update.md
├── scripts/                     # Scripts utilitários de automação
├── .agents/                     # Regras e skills para agentes de IA
└── AGENT.md                     # Guia de governança de IA
```

## 📚 Documentação da Refatoração

- [Progresso da migração hexagonal](docs/refactor/progresso-hexagonal.md) — balanço final, métricas e resíduos intencionais.
- [ADRs](docs/adr/README.md) — decisões de escopo, contratos, layout, testes, CRUD e quality gates.
- [Baseline da Fase 0](docs/refactor/fase-0-baseline.md) — comportamento registrado antes da refatoração.
- [Inventário de rotas](docs/refactor/inventario-rotas.md) — contratos HTTP mapeados.
- [Fase 18 — consolidação da escrita do CRUD](docs/refactor/fase-18-consolidacao-escrita-crud.md) — encerramento da fronteira de escrita.

---

## ⚙️ Pré-requisitos de Desenvolvimento

Antes de rodar o projeto localmente, certifique-se de possuir instalado em sua máquina:
1. **Node.js**: Recomendado a versão LTS estável. O monorepo possui suporte ao **NVM** (Node Version Manager) para controle de versões.
2. **PNPM**: Gerenciador de pacotes rápido e eficiente (v9.0.0 ou superior). Instale globalmente com `npm i -g pnpm`.

---

## 🚀 Como Iniciar (Primeiros Passos)

Siga os passos abaixo para preparar seu ambiente local:

### 1. Clonar o repositório
```bash
git clone https://github.com/GuilianoRangel/UEG-CET-PROGWEB1-20261-monorepo-ueg.git
cd monorepo-ueg2
```

### 2. Configurar o Ambiente de Versão do Node (NVM)
Caso possua o NVM instalado, ative o ambiente do repositório:
```bash
nvm use
```

### 3. Instalar Dependências do Monorepo
Instale todos os pacotes das aplicações (`apps`) e pacotes internos (`packages`) em uma única operação eficiente:
```bash
pnpm install
```

### 4. Iniciar o Ambiente de Desenvolvimento
```bash
pnpm dev
```
Ao iniciar, o backend executará automaticamente as migrations pendentes e criará de forma idempotente o **perfil Administrador**, o **perfil Usuário Padrão** e o **usuário administrador inicial** caso não existam:

| Campo | Valor / Configuração |
| :--- | :--- |
| E-mail | `admin@ueg.br` (configurável via `ADMIN_EMAIL`) |
| Senha | `admin123` (configurável via `ADMIN_PASSWORD`) |
| Perfil | `Administrador` (contém todas as permissões exceto `DADOS_SENSIVEIS`) |

> ⚠️ **Configuração de Segurança Obrigatória:**
> - `JWT_SECRET`: Obrigatória. Em produção, defina uma chave forte (sem valor padrão).
> - `ADMIN_PASSWORD`: Altere a senha padrão do admin antes de qualquer deploy em ambiente público.

---

## 🗄️ Migrations do Banco de Dados

O runtime usa **PostgreSQL** com migrations próprias em `src/database/migrations-postgres`. Os testes automatizados continuam usando SQLite em memória (`NODE_ENV=test`) para velocidade; o teste de concorrência usa PostgreSQL real.

| Comando | Descrição |
| :--- | :--- |
| `pnpm --filter backend migration:run:postgres` | Executa todas as migrations PostgreSQL pendentes |
| `pnpm --filter backend migration:revert:postgres` | Reverte a última migration PostgreSQL aplicada |
| `pnpm --filter backend migration:run` | Executa migrations no banco escolhido por `NODE_ENV` |
| `pnpm --filter backend migration:revert` | Reverte a última migration no banco escolhido por `NODE_ENV` |

Para rodar o teste de concorrência de assentos com PostgreSQL real:

```bash
POSTGRES_TEST=1 DB_HOST=127.0.0.1 DB_PORT=5433 DB_USER=postgres DB_NAME_TEST=ticket_cultural_test \
  pnpm --filter backend test:postgres
```

---

## 💻 Comandos Úteis do Workspace

Graças à integração do Turborepo, você pode executar tarefas globais a partir do diretório raiz:

| Comando | Descrição |
| :--- | :--- |
| `pnpm build` | Compila o backend e o frontend simultaneamente sem erros de type-check |
| `pnpm dev` | Inicia o backend (NestJS) e frontend (Angular) em paralelo com hot-reload ativo |
| `pnpm test` | Executa toda a suíte de testes do monorepo (Jest no backend, Vitest no frontend) |
| `pnpm typecheck` | Verifica a tipagem de todos os pacotes sem emitir arquivos |
| `pnpm lint` | Executa a análise estática; o script do backend aplica `--fix` automaticamente |

> Para o gate estrito de lint, sem correção automática, use:
> `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"`

### 🎯 Executando Comandos Filtrados (Por Aplicação)

Se você preferir atuar de forma focada em apenas um dos projetos, utilize os filtros do `pnpm`:

* **Apenas no Backend (NestJS)**:
  * Iniciar em desenvolvimento: `pnpm --filter backend dev`
  * Rodar testes unitários (Jest): `pnpm --filter backend test`
  * Compilar aplicação: `pnpm --filter backend build`

* **Apenas no Frontend (Angular)**:
  * Iniciar em desenvolvimento: `pnpm --filter frontend dev`
  * Rodar testes unitários (Vitest): `pnpm --filter frontend test`
  * Compilar aplicação: `pnpm --filter frontend build`

---

## ✅ Quality Gates

A refatoração foi concluída mantendo os quatro gates verdes. O estado atual da suíte é:

| Gate | Comando | Estado |
|---|---|---|
| Typecheck | `pnpm typecheck` | 4 tarefas com sucesso |
| Lint estrito | `pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"` | sem erros |
| Testes | `pnpm test` | 90 suítes / 505 testes |
| Build | `pnpm build` | 3 tarefas com sucesso |

Além disso, o projeto proíbe o uso de `any` no TypeScript e exige que alterações preservem os contratos HTTP documentados em [docs/refactor/inventario-rotas.md](docs/refactor/inventario-rotas.md).

---

## 🐳 Deploy em Produção com Docker (VPS)

O projeto possui suporte a **Docker Compose** preparado para publicação em VPS, expondo **apenas o frontend (Nginx)** publicamente e mantendo o **backend (NestJS)** isolado na rede interna dos containers.

### Arquitetura de Rede e Proxy Reverso

- **Frontend (`${APP_NAME:-ueg-arquitetura}-frontend`)**: único serviço com porta publicada no host (`FRONTEND_PORT`, padrão `80`). Serve o build de produção do Angular (`apiUrl: '/api'`) e atua como proxy reverso via [apps/frontend/nginx.conf](apps/frontend/nginx.conf):
  - `/api/*` → encaminhado para `http://${BACKEND_HOST}:3000/` (removendo o prefixo `/api` para evitar conflito com as rotas da SPA como `/users`, `/perfis`, `/categorias` e `/filmes`).
  - `/api/docs` → encaminhado para o Swagger UI do backend mantendo o prefixo `/api/docs`.
  - Demais rotas → atendidas pela SPA Angular (`try_files $uri $uri/ /index.html`).
- **PostgreSQL (`${APP_NAME:-ueg-arquitetura}-postgres`)**: acessível apenas na rede interna do compose, com healthcheck via `pg_isready` e dados persistidos no volume `postgres_data`.
- **Backend (`${APP_NAME:-ueg-arquitetura}-backend`)**: acessível apenas internamente na porta `3000` (`expose`), com `healthcheck` nativo, conectado ao PostgreSQL e com logs simulados no volume `backend_data` (`/data`).

### Passo a Passo para Subir no VPS

1. **Configure as variáveis de ambiente** na raiz do repositório a partir de [.env.docker.example](.env.docker.example):
   ```bash
   cp .env.docker.example .env
   ```
   Edite o arquivo `.env` definindo principalmente:
   - `APP_NAME`: prefixo dos containers (`<APP_NAME>-backend` e `<APP_NAME>-frontend`).
   - `FRONTEND_PORT`: porta pública exposta pelo Nginx (ex.: `80` ou outra porta atrás de um proxy SSL do host).
   - `JWT_SECRET` e `ADMIN_PASSWORD`: segredos fortes de produção.
   - `FRONTEND_URL` e `CORS_ORIGIN`: URL pública da aplicação (usada nos links de recuperação de senha e CORS).

2. **Construa e inicie os containers**:
   ```bash
   docker compose up -d --build
   ```
   *(Caso utilize um arquivo com outro nome, como `.env.docker`, execute `docker compose --env-file .env.docker up -d --build`.)*

3. **Comandos úteis de operação**:
   ```bash
   docker compose ps          # Verifica status, healthcheck e portas expostas
   docker compose logs -f     # Acompanha os logs dos containers
   docker compose down        # Para e remove os containers (mantendo os volumes postgres_data e backend_data)
   ```

---

## 🛡️ Diretrizes de Qualidade e Governança de Código

Se você é um desenvolvedor humano ou um agente de Inteligência Artificial (IA), você **DEVE** seguir rigorosamente as regras abaixo:

1. **🚫 Sem `any` no TypeScript**: O uso de `any` está **terminantemente proibido** sob qualquer pretexto. Todas as assinaturas de métodos, retornos, controladores, serviços, guards e variáveis devem ser explicitamente e fortemente tipados.
2. **🧪 100% Cobertura em Testes (TDD)**: Toda alteração ou nova funcionalidade deve ser suportada por testes unitários correspondentes que garantam regressão zero.
3. **📚 Leitura Prévia de Governança**: Antes de iniciar uma sessão ou gerar planos de ação, consulte obrigatoriamente:
   - [AGENT.md](AGENT.md) — Regras e Skills de IA.
   - [specs/arquitetura.md](specs/arquitetura.md) — Fluxos de Segurança, tipagens corretas e reatividade baseada em Angular Signals.

# Especificação — UX do Core Operacional (Direção A)

## 1. Contexto e Problema
Os fluxos operacionais diários do funcionário do teatro estavam fragmentados e propensos a erros operacionais:
1. O login levava sempre a uma tela intermediária somente leitura (`Evento do Dia`) mesmo em horário hábil de bilheteria.
2. A tela de emissão exibia um `<select>` livre permitindo trocar para eventos com janela fechada ou datas erradas.
3. `Gerenciar assentos` listava apenas `evento.nome` (sem data/horário/organizador), misturava catálogo físico (`Sem evento (catálogo)`, `+ Novo assento`, `Cadastrar em sequência`) com bloqueios de evento e exigia escolher o evento duas vezes (na página e no modal).
4. O menu lateral separava `Evento do Dia` (`Teatro`) de `Ingressos` e `Emitir ingresso` (`Bilheteria`).

## 2. Objetivos (Usuário Primeiro)
- **Menos cliques e carga cognitiva mínima:** levar o atendente direto à emissão em horário hábil e concentrar cada tela em uma única intenção clara.
- **Poka-Yoke contra confusão de eventos homônimos:** remover seletores livres perigosos, travar o contexto no evento selecionado e usar etiqueta inequívoca (`Início: dd/MM às HH:mm · Título · Organizador`).
- **Preservar integralmente as regras de negócio:** permissões (`AuthService`), cálculo de janela de emissão, restrições de dependentes/preferenciais e regras de bloqueio permanecem intactos.

## 3. Requisitos por Fluxo e Tela

### 3.1 Menu Lateral e Rotas
- **`sidebar-menu.config.ts`**:
  - Seção **`Operação`**: `Bilheteria` (`/ingressos/emitir`, role `ingressos:emitir`), `Evento do Dia` (`/evento-do-dia`, role `eventos:ver-ativo`), `Eventos` (`/eventos`, role `eventos:read`), `Ingressos` (`/ingressos`, role `ingressos:read`).
  - Seção **`Teatro`**: `Estrutura do Teatro` (`/estrutura-teatro`, roles `['assentos:create', 'assentos:update']`, `roleMatch: 'any'`), `Espectadores` (`/espectadores`, role `espectadores:buscar`), `Guichê da TV (demo)` (`/tv/guiche`, role `assentos:read`).
- **`app.routes.ts`**:
  - `/eventos/:eventoId/assentos` → `AssentosPageComponent` com `data: { modo: 'evento' }` (`authGuard`, `roleGuard('assentos:read')`).
  - `/estrutura-teatro` → `AssentosPageComponent` com `data: { modo: 'estrutura' }` (`authGuard`, `roleGuard('assentos:read')`).
  - `/assentos` mantido por compatibilidade com `data: { modo: 'estrutura' }`.

### 3.2 Entrada Inteligente (`EventoAtivoPageComponent`)
- Ao consultar `/evento-ativo`:
  - Se existir `eventoAtivo` e o usuário possuir `ingressos:emitir`, redireciona automaticamente (`replaceUrl: true`) para `/ingressos/emitir?eventoId=<id>`.
  - Se não possuir `ingressos:emitir`, exibe a visualização somente leitura atual (preservando acesso sem erro).
  - Em estados de espera (`proximoEvento` ou nenhum evento ativo), oferece botões claros para `Ver programação de eventos` (`/eventos?voltar=evento-do-dia`) e, quando houver `proximoEvento`, `Assentos e bloqueios deste evento →` (`/eventos/:id/assentos?voltar=evento-do-dia`).

### 3.3 Eventos (`EventosPageComponent`)
- Quando acessado com `?voltar=evento-do-dia`, exibe botão `← Voltar para Bilheteria (Evento do Dia)` no topo.
- Cards exibem badge semântico por estado/janela: `Emissão aberta` (`success`), `Agendado` / `Não iniciado` (`info`), `Encerrado` (`secondary`), `Cancelado`/`Desabilitado` (`destructive`).
- Rodapé dos cards inclui atalhos diretos conforme permissão e estado: `Abrir bilheteria` (quando em janela aberta) e `Assentos e bloqueios →` (quando não encerrado/cancelado), além de `Editar evento →`.

### 3.4 Assentos do Evento vs. Estrutura do Teatro (`AssentosPageComponent` + `BloqueioFormModalComponent`)
- **Modo `evento` (`/eventos/:eventoId/assentos`)**:
  - Travado no evento da rota (sem `<select>` de evento e sem ações de catálogo físico `+ Novo assento`, `Cadastrar em sequência`, `Editar assento`).
  - Botão de retorno contextual (`← Voltar para bilheteria`, `← Voltar para Evento do Dia` ou `← Voltar para Eventos`).
  - Cabeçalho fixo com etiqueta inequívoca (`Início: dd/MM às HH:mm · Título · Organizador`).
  - Deseleção completa: clique no assento alterna seleção, clique na fileira alterna fileira, chips na lateral com botão `×` individual e `Esc` limpa a seleção.
  - `BloqueioFormModalComponent` recebe `travarEvento: true`, ocultando seleção de abrangência e o segundo `<select>` de evento.
- **Modo `estrutura` (`/estrutura-teatro` e `/assentos`)**:
  - Focado em cadastro físico de assentos e bloqueios globais (`Todos os eventos`), sem `<select>` de evento.
  - `BloqueioFormModalComponent` recebe `travarGlobal: true` (força `abrangencia: 'TODOS'` e `motivo: 'MANUTENCAO'`).
- Sempre que um seletor de evento for exibido, usar `formatarEtiquetaEvento(evento)` com data, horário e organizador — nunca apenas `evento.nome`.

### 3.5 Bilheteria (`EmissaoPageComponent`) e Ponte de Ingressos (`IngressosPageComponent`)
- **Sem `<select>` livre de eventos**: trava automaticamente quando há 1 janela aberta (ou quando `eventoId` da URL está aberto); exibe cartões de desempate apenas entre eventos abertos quando houver 2+; exibe estado de bilheteria fechada com atalho para `Eventos` quando houver 0 abertos.
- **Cabeçalho enxuto com countdown**: `Início: dd/MM às HH:mm · Título`, pílula regressiva até o fechamento (verde, mudando para âmbar nos últimos 15 minutos), botão `Ingressos deste evento` (`/ingressos?eventoId=...&voltar=bilheteria`) e `Trocar evento aberto` apenas quando houver 2+ abertos.
- **Layout 1 (PDV à direita + Planta V4 à esquerda)**:
  - Botão `Usar sugestão (Alt+S)` alinhado à esquerda acima da planta, em azul primário sólido quando a seleção divergir da sugestão.
  - Troca de assentos 1-a-1 (FIFO) sem exigir desmarcar todos os lugares antes.
  - Menu de contexto por **clique direito** no assento (e atalho `Alt+B`) para bloquear/desbloquear pontualmente 1 assento sem sair da Bilheteria, sempre via modal de confirmação travado no evento; link discreto no rodapé para `Bloqueios em lote deste evento →`.
  - Autocomplete instantâneo de espectador (debounce, disparo a partir de 3 caracteres ou dígitos de CPF, sem listar cadastros com campo vazio — LGPD — e pré-preenchimento de CPF novo ao digitar 11 dígitos sem resultado).
- **`IngressosPageComponent`**: exibe botão `← Voltar para bilheteria` quando acessada via `?voltar=bilheteria` (e banner informativo quando filtrada por `eventoId`).

## 4. Critérios de Aceitação
- Fluxo funcional ponta a ponta no frontend sem alteração regressiva de roles/permissões.
- Testes unitários atualizados/adicionados no frontend (Vitest) cobrindo todos os fluxos alterados.
- `pnpm --filter frontend test`, `pnpm --filter frontend typecheck` e `pnpm --filter frontend build` passando sem erros.

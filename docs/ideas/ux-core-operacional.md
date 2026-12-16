# Redesenho de UX do Core Operacional (Direção A · Consolidado v4)

## Problem Statement
Como podemos guiar o funcionário do teatro nas tarefas diárias de bilheteria e gestão de assentos por evento com o mínimo de carga cognitiva, tornando praticamente impossível atuar no evento errado — mantendo todas as regras de negócio intactas?

## Recommended Direction
Adotamos a **Direção A — Separação Limpa por Contexto**, combinada com o **Layout 1 (PDV na direita)** na Bilheteria e as validações consolidadas no protótipo v4: cada tela tem uma única intenção inequívoca e o sistema conduz o funcionário pelo fluxo de menor atrito, sem alterar permissões, janelas de emissão ou regras de bloqueio. Ao entrar em horário hábil (1 evento com janela aberta e permissão `ingressos:emitir`), o sistema redireciona direto para a **Bilheteria** já travada naquele evento, eliminando o clique intermediário em `Evento do Dia` e removendo o `<select>` livre de eventos; a tela de espera (`Evento do Dia`) só permanece quando não há janela aberta ou quando 2+ eventos estão abertos simultaneamente (com cartões de desempate apenas entre os abertos).

Na **Bilheteria**, a **Planta V4** real fica em destaque à esquerda (com `Usar sugestão (Alt+S)` alinhado à esquerda e em azul primário quando houver troca manual, substituição de assentos 1 por vez em FIFO sem desmarcar os demais, `Ajustar` para 100% de zoom e `Girar (R)`), enquanto a coluna direita unifica o atendimento (`1. Espectador` com autocomplete instantâneo respeitando a LGPD e pré-preenchimento de CPF novo → `Dependentes` → `2. Assentos` → `Concluir reserva`). O cabeçalho traz `Início:` explícito, contador regressivo vivo até o encerramento (mudando para âmbar nos últimos 15 minutos) e acesso rápido a `Ingressos deste evento`, enquanto bloqueios pontuais de 1 assento na fila ocorrem via **clique direito** (ou `Alt+B`) com modal de confirmação travado no evento.

Para evitar erros em eventos homônimos (como múltiplas edições de "Quarta Cultural"), bloqueios em lote nascem **dentro do contexto do evento** (`/eventos/:eventoId/assentos`, acessado pelos cards de `Eventos` — que ganham cores semânticas de status, retorno à tela de bilheteria fechada quando originado dela, e atalhos diretos — ou pelo rodapé da Bilheteria), com deseleção completa (assento, toggle de fileira, chips com `×` e `Esc`) e modal Poka-Yoke sem segundo dropdown de evento. O cadastro físico de assentos e a manutenção global (`Todos os eventos`) ficam isolados em **Estrutura do Teatro** (`/estrutura-teatro`), visível apenas para perfis administrativos.

## Key Assumptions to Validate
- [ ] **Frequência de bloqueio durante a fila:** Clique direito / `Alt+B` na Bilheteria cobre imprevistos pontuais de 1 assento, enquanto bloqueios em lote acontecem na tela dedicada do evento sem atrito.
- [ ] **Identificação visual do evento:** `Início: dd/MM às HH:mm · Título · Organizador` e status em cores semânticas bastam para distinguir edições homônimas no guichê.
- [ ] **Separação de Estrutura Física:** Atendentes comuns não precisam criar/editar assentos físicos nem gerenciar manutenção global na rotina diária.
- [ ] **Viabilidade de dados na API atual:** Os endpoints de eventos e ingressos já fornecem dados suficientes sem quebrar regras de negócio no backend.

## MVP Scope
**Dentro do escopo:**
- Entrada inteligente pós-login (`/evento-do-dia` redirecionando direto para `/ingressos/emitir?eventoId=...` quando houver janela aberta e permissão `ingressos:emitir`; tela de espera com atalhos para `Eventos` e `Assentos e bloqueios`).
- Bilheteria em Layout 1 (PDV à direita), sem `<select>` livre de eventos, desempate guiado quando 2+ eventos abertos, cabeçalho com `Início:` + countdown vivo (< 15 min em âmbar), `Usar sugestão (Alt+S)` à esquerda, troca FIFO 1-a-1, autocomplete LGPD com pré-preenchimento de CPF novo, e menu de contexto (clique direito / `Alt+B`) para bloqueio/desbloqueio pontual com modal.
- Cards de `Eventos` com badges semânticos por status/janela, atalhos `Abrir bilheteria` e `Assentos e bloqueios →`, e botão `← Voltar para Bilheteria (Evento do Dia)` quando vindo da tela de espera.
- Separação entre `/eventos/:eventoId/assentos` (bloqueio travado no evento, sem catálogo físico, modal Poka-Yoke, deseleção completa) e `/estrutura-teatro` (planta física e manutenção global).
- Ponte `Ingressos deste evento` com retorno `← Voltar para bilheteria`.
- Menu lateral orientado à rotina (`Operação`: `Bilheteria`, `Eventos`, `Ingressos`; `Teatro`: `Estrutura do Teatro`, `Espectadores`, `Guichê da TV`).

**Fora do escopo:**
- Telas de gestão e análise (`Usuários`, `Perfis`, `Painel de Indicadores`, `Organizadores` e `Espectadores` fora do fluxo já embutido na emissão).
- Alteração de regras de negócio de permissões, janelas de emissão, bloqueios ou concorrência.

## Not Doing (and Why)
- **Não misturar Emissão e Bloqueio no mesmo clique esquerdo/aba (Direção B)** — evita *erro de modo* sob pressão de fila.
- **Não manter `<select>` livre de troca de evento dentro da Emissão** — elimina o risco de emitir ingresso para data errada ou evento com janela fechada.
- **Não listar espectadores com busca vazia no autocomplete** — preserva privacidade (LGPD) no guichê.
- **Não exibir `"Sem evento (catálogo)"`, `+ Novo assento` e `Cadastrar em sequência` na tela de bloqueios do evento** — impede confusão entre rotina de evento e configuração física do teatro.

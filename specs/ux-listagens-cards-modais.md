# Especificação — UX de Listagens em Cards Autoexplicativos e Foco em Campos Obrigatórios

## 1. Contexto e Problema
1. **Validação em modais e formulários longos**: ao tentar submeter formulários com campos obrigatórios pendentes (especialmente em modais com rolagem interna como `EventoFormModalComponent`, formulários longos de `Espectadores` e `Usuários`, e modais de `Assentos`, `Bloqueios`, `Perfis` e `Ingressos`), a tela não guia visualmente o usuário para o campo pendente — dando a impressão de que o botão "Salvar" não respondeu.
2. **Listagens com excesso de colunas e rolagem horizontal**: as telas de `Ingressos`, `Eventos`, `Espectadores`, `Usuários` e `Organizadores` apresentam tabelas largas (`whitespace-nowrap`), múltiplos botões enfileirados e dados técnicos crus (ex.: `id_organizador` em UUID na listagem de Eventos; dependentes ocultos na listagem de Espectadores), obrigando o usuário a usar scroll horizontal e interpretar estruturas de planilha.

## 2. Objetivos (Usuário Primeiro)
- **Guiar sem exigir aprendizado**: substituir listagens tabulares largas por **grades responsivas de cards** (2 a 3 cards por linha no desktop, 1 no mobile), usando ícones semânticos no lugar de paredes de rótulos, status em pílulas, menu discreto (`⋮`) para ações secundárias e filtros rápidos guiados.
- **Zero rolagem horizontal**: nenhuma listagem deve exigir barra de rolagem horizontal em telas desktop ou mobile.
- **Foco e atenção garantidos na validação**: ao submeter qualquer modal ou formulário com campos inválidos/obrigatórios, a tela deve rolar suavemente até o primeiro campo inválido, focar o controle e aplicar destaque visual momentâneo (anel de erro + pulso/tremor sutil respeitando `prefers-reduced-motion`). Quando houver múltiplos campos pendentes, exibir aviso resumido clicável.

## 3. Requisitos por Tela

### 3.1 Modais e Formulários (Transversal)
- Utilitário compartilhado `focusFirstInvalidControl` no frontend:
  - Localiza o primeiro controle inválido visível (`input`, `select`, `textarea`, `[contenteditable="true"]` ou wrapper com erro).
  - Rola suavemente (`scrollIntoView({ behavior: 'smooth', block: 'center' })`).
  - Aplica classe visual de atenção momentânea (`form-field-attention`, respeitando `prefers-reduced-motion`) e move foco ao controle sem deslocar novamente o scroll.
- Aplicar em:
  - `GenericCrudFormComponent` (aprimorar o scroll existente com destaque visual e resumo de erros múltiplos).
  - `EventoFormModalComponent` (scroll + foco + resumo clicável).
  - `AssentoFormModalComponent` e `BloqueioFormModalComponent` (permitir tentativa de envio com foco/destaque no campo inválido em vez de silenciar erro).
  - `PerfilFormModalComponent` e modal de cancelamento em `IngressosPageComponent`.
  - Formulários de `UsersListComponent` e `EspectadoresPageComponent` (incluindo dependentes).

### 3.2 Eventos (Grade 2 colunas — Agenda Cultural)
- Exibir **nome e sigla do organizador** (corrigindo a exibição do UUID cru `id_organizador`).
- Bloco visual de data estilo calendário (`DIA / MÊS`), badge semântico de status, horário, descrição com `line-clamp-2`, janela de bilheteria e ações limpas (`Editar` + menu `⋮`).

### 3.3 Organizadores (Grade 3 colunas — Cartão Institucional)
- Selo com a `sigla` em destaque, nome completo, status em pílula (`Ativo`/`Desabilitado`), ícones para e-mail e contato/telefone, e ações limpas (`Editar`/`Ativar` + menu `⋮`).

### 3.4 Ingressos (Grade 2 colunas — Metáfora de Bilhete Picotado)
- Cartão em formato de bilhete com divisor tracejado e recortes laterais separando:
  - Parte superior: código do ingresso, status (`Válido`/`Cancelado`), menu `⋮` (`Trocar assento`, `Cancelar`), título do evento e data/hora.
  - Parte inferior: titular + CPF mascarado, chips de **assentos em destaque**, chips de **dependentes** (quando houver), contador de vias + data de emissão e botão principal `Reimprimir`.

### 3.5 Espectadores (Grade 2 colunas — Cartão de Perfil com Mini-Cards de Dependentes)
- Backend (`GET /espectadores` e `GET /espectadores/busca`): incluir array resumido `dependentes` (`id`, `nomeCompleto`, `grauParentesco`, `dataNascimento`) em consulta em lote única (sem N+1 e sem expor campos sensíveis de deficiência na listagem).
- Card do titular com avatar de iniciais, nome, bairro/badge de contagem de dependentes, menu `⋮`, metadados com ícones (CPF mascarado, telefone, e-mail, data de nascimento) e seção inferior dedicada com **mini-cards em grade 2×2** dos dependentes (até 4).
- Pílulas de filtro rápido na página (`Todos`, `Com dependentes`) e alternador para exibir/recolher os mini-cards.

### 3.6 Usuários (Grade 3 colunas — Cartão de Perfil da Equipe)
- Avatar de iniciais, nome completo, perfil (`Administrador`/`Funcionário`), pílula de status (`Ativo`/`Inativo`), menu `⋮` (`Editar`, `Redefinir senha`, `Desativar`/`Reativar`), metadados com ícones (`E-mail`, `CPF` conforme permissão, `Telefone`) e ação principal no rodapé.
- Preservar integralmente todas as permissões RBAC, fluxos de busca, paginação e edição existentes.

## 4. Critérios de Aceitação
- Zero uso de `any` e conformidade com `specs/design-system.md` (sem cores hardcoded).
- Testes unitários atualizados/adicionados no backend (Jest) e frontend (Vitest).
- `typecheck`, `lint`, `test` e `build` passando em todo o monorepo.

# Plano Técnico — UX de Listagens em Cards e Foco em Campos Obrigatórios

## Branch
- `feat/ux-listagens-cards-modais` (a partir de `master`)

## Fatias Incrementais (Vertical Slices)

### Fatia 1 — Utilitário de Foco e Destaque em Campos Obrigatórios (Frontend)
1. Criar `apps/frontend/src/app/shared/utils/form-focus.util.ts` + `form-focus.util.spec.ts` (TDD) e animação acessível em `apps/frontend/src/styles.css` (`form-field-attention` com `@media (prefers-reduced-motion: reduce)`).
2. Integrar `focusFirstInvalidControl` em:
   - `GenericCrudFormComponent` (+ resumo de campos faltantes quando > 1)
   - `EventoFormModalComponent` (+ resumo clicável de campos faltantes)
   - `AssentoFormModalComponent` e `BloqueioFormModalComponent`
   - `PerfilFormModalComponent` e modal de cancelamento em `IngressosPageComponent`
   - `UsersListComponent` e `EspectadoresPageComponent`
3. Rodar testes frontend + commit atômico.

### Fatia 2 — Enriquecimento das APIs de Listagem (Backend + `@repo/utils`)
1. Atualizar `EventoDto` em `packages/utils/src/contracts/entities.ts` adicionando `organizador?: { id: string; nome: string; sigla?: string | null } | null`.
2. Atualizar `EventoRepository.listarPaginado` em `apps/backend/src/evento/infrastructure/typeorm-evento-repositorio.adapter.ts` com `leftJoinAndSelect('evento.organizador', 'organizador')`.
3. Atualizar `EspectadoresService.listar` e `pesquisar` em `apps/backend/src/espectadores/espectadores.service.ts` para buscar `DependenteEntity` em lote único (`In(ids)`) e retornar `dependentes: DependenteResumo[]` em cada item do resumo.
4. Atualizar/adicionar testes unitários Jest em backend e rodar `pnpm --filter backend test` + build de `@repo/utils` + commit atômico.

### Fatia 3 — Infraestrutura de Cards no CRUD Genérico + Eventos e Organizadores
1. Criar componente reutilizável de menu de ações `UiCardMenuComponent` (`⋮` acessível, fecha com ESC/clique fora, sem overflow clipping) em `apps/frontend/src/app/shared/components/ui/card-menu/`.
2. Estender `GenericCrudPageComponent` com suporte opcional a projeção de template de card customizado (`@ContentChild('cardTemplate')` / `cardGridClass`), mantendo `UiDataTable` como fallback para telas sem card customizado.
3. Migrar `EventosPageComponent` para Agenda Cards (grade 2 colunas com bloco de data, organizador real, status em badge, `line-clamp-2`, menu `⋮`).
4. Migrar `OrganizadoresPageComponent` para Institutional Cards (grade 3 colunas com selo de sigla, ícones e menu `⋮`).
5. Testes Vitest + commit atômico.

### Fatia 4 — Ingressos em Ticket Cards (Metáfora de Bilhete Picotado)
1. Migrar `IngressosPageComponent` para usar `cardTemplate` no `GenericCrudPageComponent` com grade de 2 colunas em formato de bilhete picotado (divisor tracejado + recortes laterais, assentos em destaque, dependentes, `Reimprimir` + menu `⋮`).
2. Testes Vitest + commit atômico.

### Fatia 5 — Espectadores em Cards de Perfil com Mini-Cards de Dependentes
1. Atualizar `EspectadorResumo` em `espectadores-api.service.ts` para incluir `dependentes?: DependenteResumo[]`.
2. Migrar a listagem de `EspectadoresPageComponent` para grade de 2 colunas com cards do Design System, ícones semânticos, mini-cards de dependentes em grade 2×2, filtros guiados e menu `⋮` (preservando todo o fluxo de formulário, paginação e RBAC).
3. Testes Vitest + commit atômico.

### Fatia 6 — Usuários em Cards de Perfil (Grade 3 Colunas)
1. Migrar a listagem de `UsersListComponent` para grade de 3 colunas com avatar de iniciais, perfil + status em pílulas, ícones semânticos e menu `⋮` (preservando todas as regras RBAC, busca, alternância ativos/inativos, paginação e formulários).
2. Testes Vitest + commit atômico.

### Fatia 7 — Verificação Final & Code Review
1. Executar `typecheck`, `lint`, `test` e `build` em todo o monorepo.
2. Revisão de qualidade multi-eixo (`code-review-and-quality`).

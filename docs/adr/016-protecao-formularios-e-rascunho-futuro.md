# ADR-016: Proteção global contra perda de dados em formulários e plano futuro de rascunhos

## Status

Aceito em 09/12/2026.

## Contexto

Nos fluxos de cadastro e edição do frontend (modais do CRUD genérico como Eventos e Organizadores, modais customizados de Assentos, Bloqueios, Sequência e Perfis, além de formulários em página como Usuários, Espectadores e Configurações do Painel), um clique acidental fora do modal (`backdrop`), a tecla `Esc`, o botão `Cancelar` ou a navegação para outra rota fechavam imediatamente o formulário e descartavam tudo o que o operador já havia digitado.

Além de impedir a perda acidental imediata, o produto deseja evoluir no futuro para suportar **persistência de rascunho** (caso o usuário saia do formulário e volte depois, recuperar automaticamente os dados que já estavam preenchidos).

## Decisão

### 1. Proteção global imediata (implementada nesta entrega)

1. Definir o contrato único `UnsavedChangesAware` (`hasUnsavedChanges(): boolean`) e o helper `hasComponentUnsavedChanges(instance)` em `apps/frontend/src/app/shared/components/ui/dialog/unsaved-changes.ts`, que detecta alterações tanto pelo método explícito quanto por `form.dirty` / `formComp().form.dirty`.
2. Centralizar a interceptação de fechamento no `UiDialogService`: qualquer modal aberto via `UiDialogService.open()` (exceto o próprio `UiConfirmDialogComponent` ou quando `guardUnsavedChanges: false`) usa `disableClose: true` no CDK e intercepta `backdropClick` e `Escape`.
   - Sem alterações não salvas (`hasUnsavedChanges() === false`): fecha imediatamente.
   - Com alterações não salvas (`hasUnsavedChanges() === true`): abre o diálogo de confirmação padrão (`UiDialogService.confirmDiscardChanges()`), nunca `window.confirm()`, exibindo:
     > *"Você tem dados preenchidos que não foram salvos. Deseja realmente sair?"*
3. Proteger os botões explícitos de `Cancelar`/`Fechar` nos modais (`GenericCrudFormModalComponent`, `AssentoFormModalComponent`, `BloqueioFormModalComponent`, `SequenciaFormModalComponent`, `PerfilFormModalComponent`, configurações do painel) e nos formulários inline (`UsersListComponent`, `EspectadoresPageComponent`).
4. Disponibilizar o guard de rota `unsavedChangesGuard` (`CanDeactivateFn<UnsavedChangesAware>`) nas rotas com formulários em página (`/admin`, `/users`, `/perfil`, `/espectadores`).

### 2. Arquitetura planejada para persistência futura de rascunhos (não implementada nesta entrega)

Para suportar restauração automática de dados ao sair e voltar no futuro sem violar LGPD nem acoplar cada formulário ao `Storage`:

1. **Serviço central `FormDraftStoreService`** em `core/forms/form-draft-store.service.ts`:
   - Chave composta por `draft:v1:<userId>:<resource>:<mode>:<entityId|'new'>`.
   - Armazenamento inicial em `sessionStorage` (escopo da aba/sessão; limpo automaticamente no logout via `AuthService.logout()`).
   - Metadados no payload salvo: `{ savedAt: string, schemaVersion: number, values: Record<string, unknown> }`, com expiração (TTL sugerido de 2 horas).
2. **Privacidade e LGPD (obrigatório):**
   - Lista explícita de exclusão (`excludedFields`): **nunca** persistir `senha`, `confirmarSenha`, `cpf`, `possuiDeficiencia`, `tipoDeficienciaId` ou quaisquer campos marcados como sensíveis (`masked: true` / `global:dados-sensiveis`).
3. **Integração incremental por formulário:**
   - Debounce de escrita (ex.: 400 ms em `form.valueChanges` enquanto `dirty`).
   - Ao reabrir o mesmo formulário com rascunho válido: aplicar valores e exibir um banner discreto *"Rascunho restaurado (salvo às HH:mm)"* com ação *"Descartar rascunho"*.
   - Limpar o rascunho automaticamente após `submit` bem-sucedido ou clique explícito em *"Descartar rascunho"*.
   - Ao sair com rascunho salvo automaticamente, a confirmação de saída poderá ser substituída ou ajustada para informar que o rascunho foi preservado localmente.

## Alternativas consideradas

- **Bloquear completamente clique no backdrop (`disableClose: true` sem interceptação):** rejeitado; piora a ergonomia quando o usuário apenas abriu o modal para consultar e não digitou nada.
- **Implementar persistência em `localStorage` imediatamente para todos os formulários:** adiado; exige curadoria de campos sensíveis (LGPD: CPF, senhas e deficiência) e limpeza no logout, merecendo entrega dedicada.

## Consequências

- Todos os modais abertos via `UiDialogService` passam a proteger dados não salvos automaticamente, incluindo futuros modais customizados (como `EventoFormModalComponent`).
- Formulários em página ficam protegidos contra clique acidental no menu lateral via `unsavedChangesGuard`.
- O desenho do futuro `FormDraftStoreService` fica registrado com requisitos explícitos de segurança e LGPD antes da implementação.

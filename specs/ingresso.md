---
id: SPEC-INGRESSO
tipo: especificacao-negocio
titulo: Emissão de Ingressos (RF004 / CU04)
versao: 1.0
data: 2026-12-08
status: aguardando-aprovacao
branch: feature/ingresso
fontes:
  - RF004 (Emitir Ingresso)
  - CU04 (Emitir Ingresso, UC004.01 a UC004.05)
  - RF005 (Manter Assento, RF005.02/04/06/11/12)
  - RF006 (Manter Evento, RF006.05)
  - RF007 (Manter Permissões)
  - RF008 (Manter Espectador)
  - RNF01, RNF04, RNF08, RNF10
  - ADR-010 (auditoria)
  - ADR-011 (concorrência bloqueio × emissão)
  - ADR-014 (sugestão determinística)
  - ADR-016 (índice único parcial e travas)
  - DER (docs/04-modelo/DER.md)
plano_tecnico: plan/ingresso-plan.md
---

# Especificação de negócio: Emissão de Ingressos (RF004 / CU04)

## 1. Visão geral e atores

O módulo **Ingresso** cobre o ciclo de vida do ingresso da bilheteria do Teatro Municipal: emissão, reimpressão, cancelamento e troca de assento. Ele é responsável por reservar assentos de forma atômica, registrar o histórico, imprimir o comprovante em bobina térmica de 80 mm e publicar a ocupação para a TV do saguão.

### Atores e permissões

| Ator | Permissões | Observações |
|---|---|---|
| Administrador | `ingressos:read`, `ingressos:emitir`, `ingressos:reimprimir`, `ingressos:cancelar`, `ingressos:trocar-assento` | Cancela e troca enquanto o evento não estiver concluído; emite somente dentro da janela de emissão. |
| Funcionário | `ingressos:read`, `ingressos:emitir`, `ingressos:reimprimir`, `ingressos:cancelar`, `ingressos:trocar-assento` | Cancela e troca somente com a janela de emissão aberta; emite somente dentro da janela. |

- `ingressos:read` é um alias de leitura para `ingressos:emitir` no mapeamento do RF007, porque a matriz não possui uma permissão de visualização de ingressos.
- As operações genéricas `ingressos:create`, `ingressos:update` e `ingressos:delete` (registradas pelo `createCrudController`) são apenas aliases internos; as rotas de escrita genérica ficam bloqueadas.

### Escopo

**Dentro do escopo**

- Tabelas `ingressos`, `ingressos_dependentes` e `ingressos_assentos`.
- API de emissão, reimpressão, cancelamento, troca de assento, listagem, detalhe e comprovante.
- Tela de listagem de reservas e tela de emissão (evento → espectador/dependentes → mapa/contador/sugestão → confirmação → impressão).
- Tela de troca de assento reaproveitando o mapa da emissão.
- Impressão em 80 mm pelo navegador, sem QR code.
- Integração com o mapa de assentos existente, com o `PublicadorDeMapa` e com o destaque da TV.
- Stubs de Evento e Espectador por contrato, com dados demo em memória.
- Auditoria em `LogAuditoria` (`common/audit`).

**Fora do escopo**

- Tabelas e módulos de Evento, Espectador, Dependente e Necessidade — são de outras pessoas.
- `RU08` (Manter Espectador), `RF006` (Manter Evento), `RF010` (Organizador) e `RF011` (Categoria).
- Evento ativo real da TV (`P-066`) — resolvido com o módulo de Eventos; o cenário extra de ocupação continua apenas como demo explícito.
- Espectador, Dependente e Necessidade reais enquanto o módulo de Espectador não entra; o cadastro rápido usa o stub demo e o CEP automático fica para a integração desse caso de uso.
- Indicadores reais do dashboard (`RF003`); o dashboard permanece demo.
- Catraca/leitor de QR code (o produto não possui leitura na portaria).
- Exclusão física ou lógica de ingresso; o ingresso só muda de status.
- Regra de assento órfão e oferta automática de acompanhante para cadeirante (revogadas).
- Cancelamento automático dos ingressos quando o evento é cancelado (`RF006.02`); o módulo de Eventos consumirá o contrato de cancelamento em uma fase futura.

## 2. Decisões fechadas

| # | Decisão | Consequência |
|---|---|---|
| D1 | Só o módulo de Ingresso é implementado; Eventos, Espectador, Dependente e Necessidade são de outras pessoas. | O Ingresso consome contratos (`ports`) e usa stubs demo até os módulos reais chegarem. |
| D2 | A entrega inclui API + telas completas. | Listagem, emissão, troca, modais e impressão entram no plano. |
| D3 | As novas tabelas usam `SERIAL` inteiro como PK. | Criar `BaseEntityInt` em `common/crud` e usar `idType: 'integer'` no `CrudConfig`. |
| D4 | Cada pessoa tem no máximo uma necessidade operacional (`CADEIRANTE` ou `OBESIDADE`). | O Ingresso não armazena necessidades; consome a elegibilidade do `EspectadorPort`. |
| D5 | O cadastro rápido de espectador/dependente usa contrato + stub em memória. | A tela e o contrato são nossos; a persistência real fica no módulo de Espectador. |
| D6 | `evento_id` é uma string temporária, a definir com o time de Eventos. | Coluna `varchar(64)` e contrato `EventoPort` com `id: string`. |
| D7 | Um ingresso válido por titular/evento. | Índice único parcial `(evento_id, espectador_id) WHERE status = 'VALIDO'`. |
| D8 | O número do ingresso é sequencial legível `AAAA-000000`. | Sequence `ingressos_numero_seq` + formatação no adapter. |
| D9 | A reimpressão é permitida até o início do evento. | `agora < evento.inicio`; depois disso, bloqueia. |
| D10 | O comprovante não tem QR code e é impresso em 80 mm pelo navegador. | CSS `@media print` e `@page { size: 80mm auto; }`. |
| D11 | A emissão/cancelamento/troca usam `TransacaoPort`/`TransacaoContext`, não o `TransactionRunner` do CRUD genérico. | As travas `FOR SHARE`, a auditoria e os repositórios compartilham o mesmo contexto transacional. |
| D12 | O CRUD genérico é usado para leitura/listagem/metadados; as escritas são casos de uso transacionais. | `IngressosService extends CrudService` para leitura; `POST /ingressos` delega ao `EmitirIngresso`; `PATCH/DELETE` genéricos retornam 405. |

## 3. Modelo de dados

### 3.1 Tipos compartilhados (`packages/utils`)

```ts
export const STATUS_INGRESSO = ['VALIDO', 'CANCELADO'] as const;
export type StatusIngresso = (typeof STATUS_INGRESSO)[number];

export const MOTIVOS_REIMPRESSAO = [
  'PERDA_DANO',
  'FALHA_IMPRESSAO',
  'VIA_ERRADA',
] as const;
export type MotivoReimpressao = (typeof MOTIVOS_REIMPRESSAO)[number];

export const NECESSIDADES_OPERACIONAIS = ['CADEIRANTE', 'OBESIDADE'] as const;
export type NecessidadeOperacional = (typeof NECESSIDADES_OPERACIONAIS)[number];

export const INGRESSO_LIMITE_ASSENTOS = 5;
export const INGRESSO_MAX_DEPENDENTES = 4;
```

### 3.2 Contratos consumidos

```ts
export interface EventoResumo {
  id: string;                       // contrato aberto com Eventos
  titulo: string;
  inicio: Date;                     // data/hora de início
  fim: Date;                        // data/hora de término
  antecedenciaEmissaoHoras: number; // padrão 2h
  toleranciaEmissaoMinutos: number; // padrão 15min
  status: 'NAO_INICIADO' | 'EM_ANDAMENTO' | 'CONCLUIDO' | 'CANCELADO' | 'DESABILITADO';
}

export interface DependenteResumo {
  id: number;                       // contrato com Espectador
  nome: string;
  dataNascimento: Date;
  grauParentesco: string;
  necessidade: NecessidadeOperacional | null;
}

export interface EspectadorResumo {
  id: number;                       // contrato com Espectador
  nome: string;
  cpf: string;                      // somente dígitos
  dataNascimento: Date;
  ativo: boolean;
  necessidade: NecessidadeOperacional | null;
  dependentes: DependenteResumo[];
}
```

- `EventoPort`: `buscar(eventoId)`, `listarDisponiveis(agora)`.
- `EspectadorPort`: `buscarPorCpfOuNome(termo)`, `buscarPorId(id)`, `criarRapido(dados)`, `adicionarDependente(espectadorId, dados)`.
- `PerfilUsuarioPort`: `obterPerfil(usuarioId)` — usado para a janela de cancelamento/troca por perfil.
- `RelogioPort`: `agora()` — testável.
- `AssentoEmissaoPort`: `carregarParaEmissao(eventoId, assentoIds)` — retorna assento + `bloqueado`/`ocupado` com `FOR SHARE` na ordem crescente de `assento.id`.

### 3.3 Tabela `ingressos`

| Campo | Tipo | Obrigatório | Default | Observação |
|---|---|---|---|---|
| `id` | SERIAL | sim | gerado | PK |
| `evento_id` | varchar(64) | sim | | Contrato com Eventos |
| `evento_titulo` | varchar(200) | sim | | Snapshot para histórico/impressão |
| `evento_inicio` | timestamp | sim | | Snapshot |
| `evento_fim` | timestamp | sim | | Snapshot; usado na consulta de ingresso futuro |
| `espectador_id` | integer | sim | | Contrato com Espectador |
| `titular_nome` | varchar(200) | sim | | Snapshot |
| `titular_cpf` | varchar(11) | sim | | Snapshot; somente dígitos |
| `numero` | varchar(20) | sim | | Único; formato `AAAA-000000` |
| `status` | varchar(20) | sim | `VALIDO` | `VALIDO` ou `CANCELADO` |
| `emitido_em` | timestamp | sim | agora | |
| `cancelado_em` | timestamp | não | null | Preenchido no cancelamento/troca |
| `usuario_emissor_id` | integer | sim | | Usuário autenticado |
| `usuario_cancelamento_id` | integer | não | null | Usuário do cancelamento/troca |
| `motivo_cancelamento` | varchar(200) | não | null | Obrigatório no cancelamento |
| `vias_impressas` | integer | sim | 1 | Incrementado na reimpressão |
| `ingresso_origem_id` | integer | não | null | Auto-FK; troca de assento |
| `version` | integer | sim | 1 | Concorrência otimista |
| `createdAt` | timestamp | sim | agora | |
| `updatedAt` | timestamp | sim | agora | |
| `deletedAt` | timestamp | não | null | Não usado; sem exclusão |
| `ultimoUsuarioId` | integer | não | null | Padrão do CRUD |

Índices:

- `UQ_ingressos_numero` — `numero` único.
- `UQ_ingressos_evento_espectador_valido` — `(evento_id, espectador_id) WHERE status = 'VALIDO'`.
- `IDX_ingressos_evento_status` — `(evento_id, status)` para listagem.
- `IDX_ingressos_titular_cpf` — `(titular_cpf)` para busca.
- `IDX_ingressos_titular_nome` — `(titular_nome)` para busca (ou busca `like`).

### 3.4 Tabela `ingressos_dependentes`

| Campo | Tipo | Obrigatório | Default | Observação |
|---|---|---|---|---|
| `id` | SERIAL | sim | gerado | PK |
| `ingresso_id` | integer | sim | | FK `ingressos(id)` `ON DELETE CASCADE` |
| `dependente_id` | integer | sim | | Contrato com Espectador; sem FK local |
| `dependente_nome` | varchar(200) | sim | | Snapshot |
| `grau_parentesco` | varchar(50) | não | null | Snapshot |
| `version` | integer | sim | 1 | |
| `createdAt`, `updatedAt`, `deletedAt`, `ultimoUsuarioId` | | | | Padrão |

Índice único: `(ingresso_id, dependente_id)`.

### 3.5 Tabela `ingressos_assentos`

| Campo | Tipo | Obrigatório | Default | Observação |
|---|---|---|---|---|
| `id` | SERIAL | sim | gerado | PK |
| `ingresso_id` | integer | sim | | FK `ingressos(id)` `ON DELETE CASCADE` |
| `evento_id` | varchar(64) | sim | | Denormalizado para o índice parcial |
| `assento_id` | uuid | sim | | FK `assentos(id)` |
| `assento_identificacao` | varchar(10) | sim | | Snapshot (ex.: `C14`) |
| `assento_tipo` | varchar(20) | sim | | Snapshot (`SIMPLES`, `DUPLO`, `CADEIRANTE`) |
| `ingresso_dependente_id` | integer | não | null | `null` = titular; FK `ingressos_dependentes(id)` |
| `status` | varchar(20) | sim | `VALIDO` | Propaga o status do ingresso |
| `version` | integer | sim | 1 | |
| `createdAt`, `updatedAt`, `deletedAt`, `ultimoUsuarioId` | | | | Padrão |

Índices:

- `UQ_ingressos_assentos_evento_assento_valido` — `(evento_id, assento_id) WHERE status = 'VALIDO'`.
- `IDX_ingressos_assentos_ingresso` — `(ingresso_id)`.
- `IDX_ingressos_assentos_dependente` — `(ingresso_dependente_id)`.

### 3.6 Sequence do número

- `CREATE SEQUENCE ingressos_numero_seq START 1;`
- O adapter lê `nextval('ingressos_numero_seq')` e formata `AAAA-000000` com o ano corrente.
- A sequence não é transacional; um rollback pode deixar lacunas. Isso é aceitável: o RF exige unicidade, não continuidade.
- O `numero` é o identificador legível impresso; o `id` interno é o SERIAL.

### 3.7 BaseEntityInt

Adicionar em `apps/backend/src/common/crud/base.entity.ts`:

```ts
export abstract class BaseEntityInt implements CrudEntity {
  @PrimaryGeneratedColumn() id!: number;
  @VersionColumn() version!: number;
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
  @DeleteDateColumn({ nullable: true }) deletedAt!: Date | null;
  @Column({ type: 'integer', nullable: true }) ultimoUsuarioId!: number | null;
}
```

As três entidades de ingresso estendem `BaseEntityInt`. O `Ingresso` é a única usada pelo `CrudService` (leitura); as filhas existem para as relações.

## 4. Regras de negócio

| ID | Regra | Fonte |
|---|---|---|
| RN-01 | A emissão exige evento existente, não cancelado/desabilitado, dentro da janela de emissão: de `inicio - antecedenciaEmissaoHoras` até `inicio + toleranciaEmissaoMinutos`. | RF004.01, RF006.05 |
| RN-02 | A emissão exige espectador titular cadastrado, ativo e maior de 18 anos; sem cadastro não há emissão. | RF004, RF008 |
| RN-03 | O ingresso tem 1 titular e de 0 a 4 dependentes menores de 18 anos; total de 1 a 5 assentos. | RF004, RF004.07, RF008 |
| RN-04 | Cada pessoa do grupo ocupa exatamente um assento; o titular tem um assento com `ingresso_dependente_id = null`; cada dependente tem exatamente um assento. | RF005.04, DER |
| RN-05 | O dependente precisa pertencer ao titular e ter nome, data de nascimento e grau de parentesco; o snapshot é gravado no ingresso. | RF004, RF008 |
| RN-06 | O assento `DUPLO` só é permitido para pessoa com necessidade `OBESIDADE`; o assento `CADEIRANTE` só para `CADEIRANTE`; `SIMPLES` é livre; `preferencial` não restringe. | RF005.02, ADR-016 |
| RN-07 | A reserva é atômica: se qualquer assento estiver bloqueado, ocupado ou inválido, nada é gravado. | RF005.04, RNF01, RNF04 |
| RN-08 | O mesmo assento não pode estar em dois ingressos válidos do mesmo evento; garantia pelo índice único parcial. | RF005.04, ADR-016 |
| RN-09 | Um titular só pode ter um ingresso válido por evento. | Decisão D7 |
| RN-10 | Um dependente não pode estar em dois ingressos válidos do mesmo evento; validação de aplicação. | Decisão D7 (extensão) |
| RN-11 | A emissão é feita por Administrador ou Funcionário, dentro da janela de emissão. | RF004.01, RF007 |
| RN-12 | A reimpressão exige ingresso válido, motivo obrigatório (`PERDA_DANO`, `FALHA_IMPRESSAO`, `VIA_ERRADA`) e `agora < evento.inicio`; mantém os mesmos assentos e incrementa `vias_impressas`. | RF004.02, CU004.02 |
| RN-13 | A reimpressão registra motivo, usuário, data/hora e número da via em `LogAuditoria`. | RF004.02 |
| RN-14 | O cancelamento exige motivo obrigatório e confirmação explícita; marca `status = CANCELADO`, `cancelado_em`, `usuario_cancelamento_id` e libera todos os assentos na mesma transação. | RF004.04, RF005.06 |
| RN-15 | O Administrador cancela enquanto o evento não estiver concluído (`agora <= evento.fim`); o Funcionário cancela somente com a janela de emissão aberta. | RF004.04, RF007 |
| RN-16 | O ingresso cancelado permanece no histórico, entra como emitido e não como válido; não há exclusão. | RF004.04 |
| RN-17 | A troca é o cancelamento do ingresso atual + emissão de um novo ingresso, na mesma transação, abrangendo titular e dependentes; os assentos antigos só são liberados se todos os novos estiverem disponíveis. | RF004.05 |
| RN-18 | O novo ingresso da troca fica vinculado ao ingresso de origem (`ingresso_origem_id`), com novo `numero` e `vias_impressas = 1`. | RF004.05 |
| RN-19 | O Administrador troca enquanto o evento não estiver concluído; o Funcionário somente com a janela de emissão aberta. | RF004.05, RF007 |
| RN-20 | A troca registra assentos anteriores, assentos novos, usuário e data/hora em `LogAuditoria`. | RF004.05 |
| RN-21 | A emissão, o cancelamento e a troca usam `TransacaoPort`/`TransacaoContext`; os repositórios, a auditoria e a trava de assento compartilham a mesma transação. | ADR-010, ADR-011, ADR-016, Decisão D11 |
| RN-22 | A emissão carrega os assentos com `FOR SHARE` em ordem crescente de `assento.id` e define `lock_timeout` curto; conflito retorna 409. | ADR-011, ADR-016 |
| RN-23 | O bloqueio de assento (manutenção/reserva) impede a emissão; o assento bloqueado não é reservado. | RF005.10 |
| RN-24 | O ingresso impresso contém titular, evento com data/hora em fonte ampliada, assentos em fonte ampliada, dependentes (sem CPF), CPF do titular com apenas os 3 últimos dígitos, número único e quantidade de vias; sem QR code. | RF004.03, RF004.06 |
| RN-25 | O CPF completo fica no snapshot interno; a listagem e o comprovante mascaram o CPF (3 últimos dígitos). A busca por CPF usa o valor completo. | RF004.06, RF008.04 |
| RN-26 | A emissão, reimpressão, cancelamento e troca são auditadas em `LogAuditoria` (`common/audit`). | RNF08, ADR-010 |
| RN-27 | Após o commit da emissão/cancelamento/troca, o sistema publica a mudança no `PublicadorDeMapa` para a TV. | RF005.11 |
| RN-28 | A seleção de assentos na emissão envia destaque transitório à TV com debounce de 200 ms; o servidor só é chamado na confirmação. | RF005.12, ADR-013 |
| RN-29 | O ingresso não pode ser criado, editado ou excluído pelas rotas genéricas de CRUD; `POST /ingressos` é a emissão, `PATCH/DELETE` retornam 405. | Decisão D12 |
| RN-30 | O cancelamento do evento (`RF006.02`) não é implementado neste módulo; o módulo de Eventos consumirá o contrato futuro de cancelamento em lote. | Fora de escopo |

### 4.1 Matriz de janelas

| Operação | Administrador | Funcionário |
|---|---|---|
| Emitir | Janela de emissão aberta | Janela de emissão aberta |
| Reimprimir | `agora < evento.inicio` | `agora < evento.inicio` |
| Cancelar | `agora <= evento.fim` e evento não cancelado/desabilitado | Janela de emissão aberta |
| Trocar assento | `agora <= evento.fim` e evento não cancelado/desabilitado | Janela de emissão aberta |

### 4.2 Máquina de estados do ingresso

```
[emissão] → VALIDO
VALIDO → CANCELADO (cancelamento)
VALIDO → CANCELADO (troca; origem do novo ingresso)
CANCELADO → ∅ (final; sem reativação)
```

- A reimpressão não muda o status; só incrementa `vias_impressas`.
- A troca cria um novo `VALIDO` e cancela o antigo na mesma transação.

## 5. Requisitos de UI/UX

### 5.1 Listagem de reservas (`/ingressos`)

- Reaproveitar `GenericCrudPageComponent` com `CrudPageConfig<IngressoDto>`.
- Colunas: número, evento (título + data/hora), titular, CPF mascarado, assentos, dependentes, status, vias, emitido em.
- Ações por linha: **Reimprimir** (`ingressos:reimprimir`), **Cancelar** (`ingressos:cancelar`) e **Trocar assento** (`ingressos:trocar-assento`), visíveis apenas para `VALIDO`.
- Ação de cabeçalho **Nova reserva** (`ingressos:emitir`) navega para `/ingressos/emitir`.
- O botão padrão de criação do CRUD fica oculto (`showCreateButton: false`); editar/excluir ficam desabilitados.
- Filtros: número, evento (select demo), titular, CPF, status e período de emissão.
- Estados de carregamento, vazio e erro; `ToastService` para sucesso/erro; modais próprios (nunca `confirm()`).

### 5.2 Emissão (`/ingressos/emitir`)

Fluxo em uma página com o mapa à esquerda e o resumo à direita, no padrão visual da tela de assentos:

1. **Evento:** carrega os eventos disponíveis no módulo real de Eventos e mostra título, data/hora e se a janela está aberta. O primeiro evento com janela aberta é selecionado por padrão.
2. **Espectador:** busca por CPF ou nome; lista resultados; seleciona o titular. Se não encontrar, abre o **cadastro rápido** (nome, CPF, data de nascimento, telefone, e-mail opcional, CEP, endereço, bairro, sexo, necessidade).
3. **Dependentes:** lista os dependentes do titular com seleção (0 a 4); permite adicionar dependente no fluxo (nome, data de nascimento, grau de parentesco, necessidade). O total `N = 1 + dependentes selecionados`.
4. **Assentos:** contador `− N +` (1 a 5); sugestão automática determinística; mapa com os assentos; seleção manual; prévia de grupo; ajuste por arraste, hover, teclado e toque; anúncio em `aria-live`.
5. **Confirmação:** resumo com titular, dependentes, assentos, evento e total; botão **Concluir reserva**.
6. **Sucesso:** abre o comprovante em `/ingressos/:id/comprovante?imprimir=1`; o navegador imprime em 80 mm.
7. **Conflito (409):** desfaz a seleção, mantém os dados cadastrais, atualiza o mapa e mostra "Assento indisponível!"; o operador escolhe novamente.
8. **Assento especial incompatível (422):** impede a reserva, destaca a mensagem e volta à seleção.
9. **Janela fechada/limite excedido (422):** bloqueia e explica.

### 5.3 Mapa, sugestão e ajuste manual

- Reutilizar `AssentoPlantaComponent` (planta v4) e o serviço puro `sugerirGrupo`/`janelaAoArrastar` de `core/ingressos`.
- A sugestão considera apenas assentos livres, simples e não preferenciais; N=1 aceita qualquer assento livre elegível.
- O grupo fica em uma fileira/bloco, com números consecutivos; a chave determinística é fileira, distância do centro ao eixo (`|média y − 470|`), bloco (SUPERIOR/CENTRAL/INFERIOR) e primeiro número.
- Hover: contorno tracejado do grupo + etiqueta "Fileira F · 13–15"; clique fixa.
- Arraste: move o grupo preservando o ponto de agarre; alvo inválido mantém a última posição válida; `Esc` cancela; raio de ~24 px; toque longo em dispositivos touch.
- Teclado: setas movem o grupo na fileira/fileira acima/abaixo; `Enter` confirma; apenas posições válidas.
- Se não houver N lugares juntos: mantém a quantidade e a seleção anteriores e anuncia "Não há N lugares livres juntos nesta sessão".
- Mudar N recalcula do zero e descarta o ajuste manual.
- Não há regra de assento órfão.

### 5.4 TV e destaque

- Após emissão/cancelamento/troca, publicar no `PublicadorDeMapa` (SSE) para a TV.
- A seleção de assentos envia `PUT /eventos/:eventoId/destaque` com até 5 identificações (`A17`), debounce de 200 ms; renova a cada 5 s; `DELETE` ao concluir, sair ou cancelar.
- O destaque nunca impede a emissão e expira em 10 s.
- No modo demo de emissão, o cenário extra de ocupação da TV (`cenario-tv-demo.json`) deve ser desativado ou conciliado com os ingressos reais para que o mapa operacional e a TV mostrem a mesma ocupação.

### 5.5 Impressão e comprovante (`/ingressos/:id/comprovante`)

- Página dedicada com o comprovante em 80 mm; `@media print` oculta sidebar/header e o resto da aplicação.
- Conteúdo: nome do titular; evento com data/hora em fonte ampliada; assentos em fonte ampliada; nomes dos dependentes; CPF do titular mascarado (3 últimos dígitos); número único; quantidade de vias; "Substitui a via anterior" quando reimpressão/troca; sem QR code.
- `?imprimir=1` dispara `window.print()` após o render; botão **Imprimir** disponível.
- A impressão física depende da impressora térmica conectada à estação; o CI valida o DOM/CSS.

### 5.6 Acessibilidade e feedback

- `aria-live` para a sugestão e para as mensagens de conflito.
- Foco visível, contraste, navegação por teclado e `prefers-reduced-motion`.
- Textos de erro claros, sem detalhe técnico; 500 com identificador de correlação.
- Loading, vazio e erro em todas as telas.
- Modais próprios do Design System; nunca `confirm()`/`alert()`.

## 6. Critérios de aceitação (CU04)

### UC004.01 — Emitir ingresso

- [ ] Emite 1 a 5 assentos para titular + dependentes, com janela aberta e cadastro válido.
- [ ] Grava um único ingresso com todos os assentos e dependentes.
- [ ] Reserva atômica: qualquer assento indisponível gera 409 e nada é gravado.
- [ ] Assento especial sem elegibilidade gera 422.
- [ ] Limite de 5 e janela fechada geram bloqueio.
- [ ] Impressão em 80 mm com CPF mascarado, sem QR.
- [ ] Auditoria e atualização da TV após o commit.

### UC004.02 — Reimprimir ingresso

- [ ] Reimprime ingresso válido com motivo obrigatório, até o início do evento.
- [ ] Mantém ingresso e assentos; incrementa `vias_impressas`; marca a via anterior como substituída.
- [ ] Registra motivo, usuário, data/hora e via em `LogAuditoria`.
- [ ] Bloqueia ingresso cancelado, inexistente, sem motivo ou após o início.

### UC004.03 — Reservar com sugestão de grupo

- [ ] Sugestão determinística de N assentos (1 a 5) com as regras do RF004.07.
- [ ] Grupo em uma fileira/bloco, consecutivo; não atravessa corredor.
- [ ] Sem grupo válido, mantém a seleção anterior e anuncia a mensagem.
- [ ] Ajuste manual por hover, arraste, teclado e toque.
- [ ] TV atualizada ao soltar/debounce; servidor só na confirmação.
- [ ] `aria-live` anuncia a sugestão.

### UC004.04 — Cancelar ingresso

- [ ] Cancela ingresso válido com motivo obrigatório.
- [ ] Administrador até o fim do evento; Funcionário somente na janela.
- [ ] Libera todos os assentos na mesma transação; publica na TV; audita.
- [ ] Ingresso cancelado permanece no histórico como emitido, não válido.

### UC004.05 — Trocar assento

- [ ] Troca o ingresso inteiro (titular + dependentes) em transação única.
- [ ] Cancela o antigo e cria o novo vinculado à origem, com novo número.
- [ ] Se qualquer novo assento estiver indisponível, rollback total e 409; o antigo permanece.
- [ ] Janela por perfil; elegibilidade dos novos assentos.
- [ ] Auditoria com assentos anteriores/novos, usuário e data/hora; TV atualizada; nova via impressa.

## 7. Riscos e premissas

| Risco/premissa | Mitigação |
|---|---|
| `evento_id` sem contrato fechado com Eventos | `varchar(64)` + `EventoPort`; trocar o adapter quando o módulo real chegar. |
| Espectador/Dependente de outro time | `EspectadorPort` + stub em memória; a tela usa o contrato demo; troca posterior. |
| Duas transações no projeto (`TransactionRunner` × `TransacaoContext`) | As escritas do ingresso usam `TransacaoPort`; o CRUD genérico fica só para leitura. |
| Trava `FOR SHARE` ainda não existe no repositório de assentos | Adicionar `carregarParaEmissao` com `pessimistic_read` e teste de concorrência com Postgres real. |
| Cenário demo da TV divergir do mapa operacional | Desativar o cenário extra no modo demo de emissão ou semear os ocupados como ingressos. |
| `ingressos:read` não existe no RF007 | Alias para `ingressos:emitir` no `role-rf007.mapper`. |
| Lacunas na sequence de número | Aceitável; o RF exige unicidade, não continuidade. |
| Impressora física ausente no CI | Validar DOM/CSS e o fluxo de `window.print()`; teste manual na estação. |
| Rotas genéricas de escrita do CRUD | `POST` = emissão; `PATCH/DELETE` = 405; roles extras são aliases. |
| Dashboard/evento real fora do escopo | `P-066` e `RF003` seguem com o time responsável; o ingresso grava os dados para a futura integração. |

## 8. Rastreabilidade

| Fonte | Onde está coberto |
|---|---|
| RF004.01 | RN-01, RN-02, RN-03, RN-04, RN-11, UC004.01 |
| RF004.02 | RN-12, RN-13, UC004.02, §5.5 |
| RF004.03 | RN-24, §5.5 |
| RF004.04 | RN-14, RN-15, RN-16, UC004.04 |
| RF004.05 | RN-17, RN-18, RN-19, RN-20, UC004.05 |
| RF004.06 | RN-24, RN-25, §5.5 |
| RF004.07 | RN-03, RN-06, §5.3, UC004.03 |
| RF004.08 | §5.3, UC004.03 |
| RF005.02 | RN-06 |
| RF005.04 | RN-07, RN-08, RN-22 |
| RF005.06 | RN-14 |
| RF005.11 | RN-27, §5.4 |
| RF005.12 | RN-28, §5.4 |
| RF007 | §1, RN-11, RN-15, RN-19 |
| RF008 | RN-02, RN-03, RN-05, RN-25 |
| RNF08 / ADR-010 | RN-13, RN-20, RN-26 |
| ADR-011 / ADR-016 | RN-21, RN-22 |
| ADR-014 | RN-06, §5.3 |

## 9. Referências

- `RF004` — `docs/02-requisitos/RF/RF004-emitir-ingresso.md`.
- `CU04` — `docs/03-casos-de-uso/CU04-emitir-ingresso.md`.
- `RF005`, `RF006`, `RF007`, `RF008` — `docs/02-requisitos/RF/`.
- `DER` — `docs/04-modelo/DER.md`.
- `ADR-010`, `ADR-011`, `ADR-014`, `ADR-016`.
- `docs/05-planos/emitir-ingresso/emitir-ingresso-plan.md`.
- `docs/05-planos/manter-assentos/assentos.md`.
- `docs/guia-de-design.md`.
- Plano técnico: [plan/ingresso-plan.md](plan/ingresso-plan.md).

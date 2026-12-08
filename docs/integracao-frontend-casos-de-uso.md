# Integração das telas do Ticket Cultural

Este guia descreve o estado atual do frontend Angular e os pontos necessários para integrar Manter Usuário e Manter Permissão às telas dos demais casos de uso. O banco e os schemas finais ainda estão em definição; a API real precisa ser validada com PostgreSQL após as migrations.

## Estrutura compartilhada

O projeto Angular fica em `apps/frontend`. `src/app/app.html` monta o `ui-shell` para usuários autenticados, com `app-header`, `app-sidebar` e `router-outlet`. Esses componentes já são compartilhados: a tela de um caso de uso deve ser renderizada no outlet, sem criar outro cabeçalho ou outra barra lateral.

| Responsabilidade | Arquivo |
| --- | --- |
| Rotas e guards | `src/app/app.routes.ts`, `src/app/core/auth/auth.guard.ts` |
| Sessão, roles e login | `src/app/core/auth/auth.service.ts` |
| Cabeçalho e logout | `src/app/core/components/header.component.ts` |
| Menu lateral e visibilidade por role | `src/app/core/components/sidebar/app-sidebar.component.ts` e `sidebar-menu.config.ts` |
| Layout, cores e componentes | `src/app/shared/components/` e `src/styles.css` |
| Diálogos | `src/app/shared/components/ui/dialog/ui-dialog.service.ts` |
| Mensagens de campo | `src/app/shared/components/ui/mensagem-erro.component.ts` |
| API de usuários | `src/app/pages/admin/usuarios-api.service.ts` |

Para adicionar uma tela, registre sua rota em `app.routes.ts`, aplique `authGuard` e a role correspondente quando necessário, e adicione o item ao `SIDEBAR_MENU_ITEMS`. Os itens Eventos e Assentos estão marcados como `unavailable` porque as rotas dessas implementações ainda não foram integradas nesta branch; substitua os placeholders pelos caminhos e roles reais após a integração. O painel atual é uma tela existente, mas precisa ser alinhado ao caso de uso de indicadores.

O menu recebe roles do `AuthService`; ocultar um botão ou proteger uma rota no Angular não substitui a autorização no backend. O backend deve verificar cada operação e consultar permissões atuais, inclusive após alteração de perfil. Evitem duplicar componentes de cabeçalho, menu, diálogos e tratamento de mensagens nas branches.

## Rotas existentes

| Caminho | Uso |
| --- | --- |
| `/login` | Login existente; `guestGuard` redireciona uma sessão ativa. O caso de uso de login está sob responsabilidade de outro integrante. |
| `/forgot-password`, `/verify-recovery-code`, `/reset-password` | Recuperação por código de 6 dígitos, com validade de 5 minutos e até 5 tentativas. |
| `/users` e `/admin` | Lista e manutenção de usuários; exigem `users:read`. |
| `/perfil` | Abre a edição do próprio usuário com o mesmo componente; exige `users:read`. |
| `/perfis` | Tela genérica legada de perfis; ainda precisa ser alinhada aos perfis fixos do sistema. |
| `/dashboard`, `/access-denied` | Painel existente e tela de acesso negado. |

Os perfis do domínio são `1 = Funcionário` e `2 = Administrador`. O usuário autenticado no backend e o identificador usado na API de usuários são numéricos. Atenção: a interface `User` antiga em `AuthService` ainda declara `id: string`; esse contrato precisa ser alinhado com o colega de login antes da integração definitiva.

## Contrato de usuários utilizado pela tela

Os caminhos abaixo são relativos a `environment.apiUrl`. A tela atual usa `UsuariosApiService` e espera:

| Método e caminho | Uso e resposta esperada |
| --- | --- |
| `GET /users?page=1&limit=10&search=...&ativo=true` | `{ dados, total, pagina, limite }`; cada item contém `id`, `nomeCompleto`, `email`, `telefone`, `perfil`, `ativo` e `cpf` apenas quando autorizado. A interface permite 10, 20 ou 50 por página. |
| `GET /users/:id` | Dados completos para administrador ou titular; para outro funcionário, dados resumidos. A tela de edição precisa dos dados completos. |
| `POST /users` | Cadastro administrativo com nome, e-mail, CPF, data de nascimento, telefone, CEP, endereço, bairro, senha e perfil. |
| `PATCH /users/:id` | Edição de dados; funcionário só edita a própria conta e não envia CPF ou perfil. |
| `DELETE /users/:id` | Desativação lógica. |
| `PATCH /users/:id/activate` | Reativação. |
| `POST /users/verificar-duplicidade` | `{ campo: 'email' | 'cpf' | 'telefone', valor, usuarioId: number | null }` retorna `{ duplicado: boolean }`. É autenticado e restrito; a gravação deve repetir a verificação. |
| `POST /users/:id/reset-password` | Recebe `{ novaSenha }` e define uma senha temporária; o alvo deve trocá-la no próximo login, inclusive quando for Administrador. |

CPF é tratado como **string de dígitos**, para manter zeros à esquerda; a pontuação é visual. A lista mostra CPF para administrador. O frontend apresenta erros por campo quando recebe códigos como `EMAIL_DUPLICADO`, `CPF_DUPLICADO`, `TELEFONE_DUPLICADO` ou detalhes de validação. O backend continua responsável por validar, autorizar e proteger unicidade no banco.

**Dependência entre commits:** nesta cópia de trabalho, o suporte do backend a `POST /users/verificar-duplicidade`, ao CPF opcional na lista e ao indicador de troca de senha também está alterado, mas ainda não foi incluído no commit do frontend. Para usar essas funções com a API real, integrem e versionem essas mudanças de backend antes de considerar o fluxo completo. O modo de demonstração possui respostas próprias para essas operações.

`AuthService` solicita `POST /auth/login` com `{ email, senha }`, espera `{ access_token }` e consulta `GET /auth/me/roles`, que retorna `{ roles: string[] }`. O token fica em `localStorage` e o interceptor o envia nas requisições. Confirmar esse contrato e a política de sessão com o responsável por login antes de integrar.

## Troca de senha e integração do login

O administrador define a senha inicial no cadastro. Funcionários são marcados para troca obrigatória; Administradores são isentos da senha inicial, mas a senha temporária definida no reset administrativo força a troca no próximo login. O login aplica a restrição no servidor, não apenas na navegação. O documento [integração da troca de senha inicial](integracao-troca-senha-inicial.md) explica a inversão entre `exigeTrocaSenha` e `senhaTrocada` e os passos de integração. Não retornem senha ou hash pela API.

Na edição de usuário, o link **Esqueci minha senha** navega para `/forgot-password`. O fluxo usa código de 6 dígitos enviado por e-mail, com validade de 5 minutos e até 5 tentativas, seguido da tela de nova senha com confirmação. O login impede o uso das outras operações quando a troca inicial estiver pendente.

## Ambiente e demonstração

Na raiz do monorepo, execute `npm --prefix apps/frontend run start`. O servidor Angular usa a configuração de desenvolvimento e o endereço indicado no terminal.

Em `src/environments/environment.ts`, `useMockApi: true` habilita `demoInterceptor`: ele simula login, roles e endpoints de usuários sem banco. As contas são `admin@demo.local` e `funcionario@demo.local`, ambas com senha `Demo@123`. Os demais usuários fictícios são apenas registros de lista; mudanças são perdidas ao recarregar. A recuperação simulada não envia e-mail e o mock não cobre os endpoints dos demais casos de uso.

Para conectar ao backend real, defina `useMockApi: false`, confira `apiUrl` e saia da sessão de demonstração antes de entrar novamente. A configuração de produção usa `useMockApi: false`. Não use os dados fictícios como credenciais de implantação.

## Sequência sugerida para integração

1. Compartilhar as branches e comparar alterações em `app.routes.ts`, `app.html`, menu, autenticação, `styles.css`, contratos de `packages/utils` e interceptors. Resolver conflitos preservando o shell e o sistema visual comuns.
2. Validar login, recuperação por código e troca obrigatória da senha inicial no ambiente integrado; conferir ID numérico e formatos HTTP.
3. Ligar os itens do menu às rotas e roles reais de Eventos, Assentos e Indicadores; verificar as permissões também na API. A branch `origin/feature/manter-assento` já foi identificada localmente e deve ser comparada com sua versão mais recente.
4. Confirmar schema, constraints e migrations com o grupo. Após criar as tabelas, verificar cadastro, pesquisa, paginação, edição, desativação, duplicidade, perfis e auditoria com o banco real.
5. Revisar os estados das telas no Figma, acessibilidade, navegação por teclado, responsividade e tratamento de falhas; rodar os testes dos módulos integrados. O build recente do frontend passou com aviso de tamanho do bundle.

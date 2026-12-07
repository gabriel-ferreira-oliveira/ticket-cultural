# Plano preliminar — telas de usuário e permissão

As imagens exportadas estão em `C:\Programacao\PROG-WEBII\Telas_Figma-Ticket`. A análise visual incluiu a lista, o cadastro com menu recolhido e a edição pelo administrador; os nomes das demais imagens indicam estados alternativos que devem ser conferidos individualmente durante a implementação.

## Telas e estados identificados

- Lista com busca por nome ou CPF, colunas de nome, e-mail, CPF, perfil e status, e ações de edição e desativação.
- Cadastro com perfil, informações pessoais, endereço, senha provisória, menu recolhível, confirmação e erros de duplicidade, campos obrigatórios e sessão expirada.
- Edição por administrador ou funcionário, sem alterações, confirmação, rebaixamento de administrador, validações, usuário não encontrado e acesso negado.
- Desativação com confirmação, cancelamento, bloqueio da própria conta, falta de permissão e erro de conexão; perfil com último administrador, foco de teclado e falha de log.
- O desenho mostra CPF na lista, mas a resposta atual retorna apenas dados resumidos; definir com a equipe a exposição autorizada. O desenho também mostra senha existente e opção de exigir troca para novos usuários: a API atual não retorna senha e não implementa essa opção. A senha não pode ser recuperada a partir do hash; combinar com o colega de login um fluxo seguro de redefinição e a regra de troca antes de construir esses controles.

## Estado atual

- O Angular já tem autenticação, shell, componentes de formulário, diálogo e notificações. A branch `origin/feature/manter-assento` demonstra o uso desses componentes e serviços tipados.
- A página existente de usuários usa o CRUD genérico antigo, UUID, `/users/meta` e o formato `items`. O backend novo usa IDs inteiros, não expõe esses metadados e retorna `dados`, `total`, `pagina` e `limite`. A página ainda precisa ser substituída.
- A página genérica de perfis permite um modelo diferente dos perfis fixos 1 (Funcionário) e 2 (Administrador). Deve ser alinhada ao fluxo de atribuição de perfil do usuário.
- Login e recuperação pertencem ao caso de uso do colega. A troca obrigatória da senha do administrador inicial depende de contrato e implementação conjunta com o backend de autenticação.

## Sequência proposta

1. Conferir individualmente as imagens e seus estados de confirmação e erro; identificar elementos compartilhados com assentos e login e adaptar o menu recolhível.
2. Definir contratos TypeScript de usuário e paginação em `packages/utils`, com IDs `number` e perfil `1 | 2`. Definir como distinguir resposta resumida de detalhada e alinhar nomenclatura de paginação com a equipe.
3. Criar serviço Angular em `apps/frontend/src/app/pages/admin/` para `GET /users`, `GET /users/:id`, `POST /users`, `PATCH /users/:id`, `DELETE /users/:id`, `PATCH /users/:id/activate` e `POST /users/:id/reset-password`. Tratar 400, 401, 403, 404 e 409; não manipular hash de senha.
4. Implementar listagem, busca, paginação e estados de carregamento, vazio e erro. Usar componentes visuais compartilhados e obter permissões do serviço de autenticação.
5. Implementar cadastro e edição com formulários reativos e validações do backend. Administrador cadastra e altera perfil; funcionário edita apenas a própria conta, sem CPF ou perfil. Confirmar ações de desativação e alteração de perfil; atualizar a sessão após mudanças relevantes.
6. Integrar detalhes e mensagens acessíveis. Não exibir dados cadastrais que a API não retorna para outros funcionários e nunca solicitar senha existente ao backend.
7. Conciliar rotas, menu, componentes, estilos e contratos com a branch do colega, evitando duplicar shell, autenticação e serviços. A verificação da permissão no backend permanece obrigatória.
8. Após definição das tabelas e migrations, validar fluxos completos no PostgreSQL, incluindo administrador inicial, edição própria, acesso negado e tratamento de conflitos. Acrescentar testes relevantes de serviços, guards e formulários.

## Dependências e decisões

- Confirmar as telas efetivas e as versões finais das demais branches antes de implementar a aparência.
- Definir com o responsável pelo login o fluxo de troca obrigatória de senha e o contrato da sessão.
- Validar a API de usuários com o banco real; a criação das tabelas e as migrations ainda estão pendentes.
- Revisar transações, concorrência, unicidade e auditoria dos endpoints antes da integração em produção.

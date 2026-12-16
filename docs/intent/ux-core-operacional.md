# Alinhamento de Intenção — UX do Core Operacional

## Resultado esperado
Redesenhar os fluxos do core operacional para guiar o funcionário com carga cognitiva mínima e blindá-lo contra erros (como atuar na "Quarta Cultural" errada ou emitir ingresso em evento indevido).

## Usuário principal
Funcionário do teatro (usuário final não-técnico na rotina diária de atendimento na bilheteria e preparo de eventos).

## Por que agora
As telas atuais funcionam tecnicamente, mas estão fragmentadas e dão margem a erros operacionais. Se o funcionário precisar parar, procurar em qual evento está ou dar voltas entre telas desconectadas, tende a rejeitar o sistema e querer voltar ao método anterior.

## Critério de sucesso
- Em horário hábil (janela de emissão aberta), o sistema leva direto à tela de emissão sem clique intermediário em `Evento do Dia`.
- Funcionalidades correlatas (evento, emissão, bloqueio/desbloqueio de assentos e ações rápidas de bilheteria) trabalham no mesmo contexto, sem obrigar o funcionário a sair da tela e caçar o evento novamente.
- Fica inequívoco em qual evento o funcionário está agindo — mesmo quando existem vários eventos com nomes idênticos ou parecidos (ex.: múltiplas edições de "Quarta Cultural").

## Restrições
- Liberdade para reorganizar/fundir telas, simplificar o menu lateral e fazer ajustes pontuais no backend quando aprovados.
- Todas as regras de negócio existentes devem permanecer intactas (permissões/roles, janelas de emissão, regras de bloqueio e emissão).

## Fora de escopo
- Telas de gestão e análise (`Usuários`, `Perfis`, `Painel de Indicadores`, `Organizadores` e `Espectadores` fora do que já se conecta à emissão).
- Reescritas de regras de negócio.

## Regra de processo
- Explorar direções de UX (`idea-refine`) e validar **protótipos visuais interativos** seguindo a identidade visual real do projeto **antes** de alterar qualquer arquivo de código do repositório ou realizar commits.

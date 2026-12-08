# ADR-014: Modelo de dados, transações e impressão do ingresso

## Status

Aceito em 08/12/2026. Complementa o RF004/CU04 e o ADR-011.

## Contexto

A bilheteria precisa emitir, reimprimir, cancelar e trocar assentos de um
ingresso com segurança concorrente, sem depender ainda do módulo real de
Eventos nem do módulo de Espectadores (ambos de outros times). O DER da base
de conhecimento define `evento_id` como string e as tabelas de ingresso com
chaves estrangeiras; o restante do sistema usa PK UUID.

## Decisão

- **Chaves primárias:** as tabelas `ingressos`, `ingressos_dependentes` e
  `ingressos_assentos` usam `SERIAL`/inteiro (`BaseEntityInt`). O contrato
  externo expõe `id` como string, convertido no `toJSON`.
- **Contrato temporário de evento:** `evento_id` é `varchar(64)`; o título,
  início e fim são gravados como snapshots no ingresso para que a listagem, a
  troca e o comprovante não dependam do módulo de Eventos.
- **Snapshots:** titular (nome/CPF), evento (título/início/fim), assento
  (identificação/tipo) e dependente (nome/parentesco) são copiados no momento
  da emissão. Dados clínicos nunca são persistidos no ingresso.
- **Escritas transacionais:** emissão, reimpressão, cancelamento e troca usam
  `TransacaoPort` + `TransacaoContext`, para que `FOR SHARE`, auditoria e
  repositórios compartilhem a mesma transação. O CRUD genérico de ingressos é
  somente leitura (`PATCH`/`DELETE` respondem 405).
- **Concorrência:** emissão e troca carregam assentos com
  `SELECT ... FOR SHARE` em ordem determinística e usam `lock_timeout` curto;
  índices únicos parciais garantem um ingresso válido por titular/evento e um
  assento válido por evento.
- **Numeração:** sequência PostgreSQL gera `AAAA-000000`; a reimpressão
  incrementa `vias_impressas` com versão otimista e a troca gera um novo
  ingresso com `ingresso_origem_id`.
- **Impressão:** comprovante em 80 mm (`@page size: 80mm auto`) sem QR code,
  com CPF mascarado e fonte ampliada para evento/assento.
- **Permissões:** `ingressos:read` é alias de `ingressos:emitir` no
  `role-rf007.mapper`; as demais operações usam as roles próprias de
  reimpressão, cancelamento e troca.
- **Demonstração:** enquanto os módulos reais não chegam, `Evento` e
  `Espectador` são ports com adaptadores demo em memória, controlados por
  `INGRESSO_DEMO`. O cenário extra de ocupação da TV é desativado quando a
  bilheteria demo está ativa, para que TV e mapa operacional concordem.

## Alternativas consideradas

- **Usar UUID como no restante do sistema:** rejeitado; o DER de ingressos
  define PK inteira e a numeração legível é sequencial.
- **Ler título/início do evento em tempo real:** rejeitado; acoplaria listagem,
  troca e comprovante ao módulo de Eventos, que ainda não existe.
- **Escrever pelo CRUD genérico:** rejeitado; a emissão precisa de regras de
  janela, elegibilidade, assentos e auditoria em uma única transação.
- **Confiar apenas no índice único:** insuficiente para emissão × bloqueio;
  o ADR-011 já define `FOR SHARE`.

## Consequências

- O módulo real de Eventos deve fornecer o `EventoPort` e manter o contrato
  `evento_id` string; o demo permanece como fallback de desenvolvimento.
- A base de conhecimento (DER/especificação) registra a divergência de PK
  inteira e os snapshots até a integração definitiva.
- O `P-066` continua aberto: a bilheteria está pronta, mas a operação real
  aguarda o evento e os cadastros de outros times.

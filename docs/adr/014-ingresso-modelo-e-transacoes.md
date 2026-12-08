# ADR-014: Modelo de dados, transações e impressão do ingresso

## Status

Aceito em 08/12/2026. Complementa o RF004/CU04 e o ADR-011.

## Contexto

A bilheteria precisa emitir, reimprimir, cancelar e trocar assentos de um
ingresso com segurança concorrente. Na época da decisão original, os módulos
reais de Eventos e Espectadores ainda não estavam integrados; ambos já foram
integrados na `master`. O DER da base de conhecimento define `evento_id` como
string e as tabelas de ingresso com chaves estrangeiras; o restante do sistema
usa PK UUID (exceto Espectador/Dependente e Ingresso, que usam PK inteira).

## Decisão

- **Chaves primárias:** as tabelas `ingressos`, `ingressos_dependentes` e
  `ingressos_assentos` usam `SERIAL`/inteiro (`BaseEntityInt`). O contrato
  externo expõe `id` como string, convertido no `toJSON`.
- **Contrato de evento:** `evento_id` é `varchar(64)` e o título, início e fim
  continuam gravados como snapshots no ingresso para que a listagem, a troca e
  o comprovante não dependam de consultas ao evento em tempo real.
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
- **Integração real (atualização em 08/12/2026):** os stubs demo de Evento,
  Espectador (`INGRESSO_DEMO`) e cenário extra da TV (`TV_DEMO`) foram
  removidos do backend. `EventoPort` usa o módulo real de Eventos,
  `EspectadorPort` usa `EspectadorIngressoAdapter` (com endpoints reais
  `/ingressos/espectadores`, e-mail obrigatório, IDs inteiros e mapeamento de
  necessidade `FISICA`), e `ConsultarMapaPublico` usa apenas o mapa real.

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

- Os módulos reais de Eventos e Espectadores fornecem `EventoPort` e
  `EspectadorPort` sem alterar os casos de uso de emissão/troca/cancelamento.
- A base de conhecimento (DER/especificação) registra a divergência de PK
  inteira e os snapshots.
- O `P-066` está encerrado para evento, espectador, CEP automático e TV.

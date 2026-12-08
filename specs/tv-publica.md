# TV pública do saguão

## 1. Objetivo

Exibir, em tela cheia e sem login, o mapa do evento ativo do dia com a forma do Teatro Municipal, uma playlist de vistas 2D/3D e o destaque transitório dos assentos em seleção no guichê.

Requisitos canônicos: `RF005.11` e `RF005.12`; caso de uso `CU05` (UC005.03 e UC005.05); decisões em ADR-013 e ADR-015.

## 2. Escopo

- Rota pública `/tv`, fora do shell, somente leitura.
- Mapa 2D com palco à esquerda, planta v4 e convenção da plateia.
- Vistas Isométrica, Do palco, Lateral, Da plateia, Vista da poltrona e Vista de trás.
- Playlist de 8 s, transição ortográfica de 1,4 s, fade de 300 ms e `prefers-reduced-motion`.
- SSE com eventos `snapshot`, `mapa`, `destaque` e `ping`.
- Destaque do guichê em memória: 5 assentos por usuário, 4 guichês, TTL de 10 s e renovação de 5 s.
- Evento ativo real do módulo de Eventos; o cenário extra de ocupação fica atrás de `TV_DEMO`, com selo “Demonstração”.
- Guichê de demonstração `/tv/guiche`, autenticado, que publica pela API real.

## 3. Playlist

- Exatamente 1 assento na seleção atual: Mapa 2D, Vista da poltrona e Vista de trás.
- Zero ou 2+ assentos: Mapa 2D, Isométrica, Do palco, Lateral e Da plateia.
- A TV pinta a união dos destaques; a playlist usa a seleção do guichê que mudou por último.
- Renovação do mesmo conjunto não reinicia a playlist.

## 4. Contrato

```text
GET    /publico/tv                     → snapshot público
GET    /publico/tv/stream              → SSE
PUT    /eventos/:eventoId/destaque     { "assentoIds": ["D6"] }  → 204
DELETE /eventos/:eventoId/destaque                                  → 204
```

- `PUT`/`DELETE` exigem JWT com `assentos:read`.
- O SSE não leva usuário, dado pessoal nem motivo de bloqueio.
- Assento indisponível/inexistente → 409; excesso de chamadas → 429; mais de 5 assentos → 400.
- Nada é gravado em banco ou auditoria.

## 5. Referência visual

- Fonte: `assento-planta.referencia.ts` (388 assentos; IMP1/IMP2 fora do mapa).
- Checkpoints: `referencia-tv-checkpoints-plateia.json`.
- Imagem: `referencia-tv-plateia.png`.
- D6 é esquerda, G18 é centro e H32 é direita; a vista de trás usa `y`, não o nome do bloco.
- O duplo ocupa o dobro no eixo `y`; o destaque da vista de trás permanece pequeno.

## 6. Fora do escopo

- Tela de Emissão, reserva atômica e evento ativo real.
- Publicação automática de emissão/cancelamento/troca.
- Destaque gravado em banco ou auditado.

## 7. Critérios de aceite

- A TV abre sem login e recebe o snapshot por SSE.
- O motor acerta os checkpoints da plateia.
- Um assento mostra poltrona/trás; um grupo mostra as cinco vistas ambientes.
- O guichê demo publica D6, G18, H32 e G18/G19/G20, renova e limpa.
- Após 10 s sem renovação, o destaque some.
- Nenhum dado pessoal aparece no payload público.
- Testes, typecheck, build e lint verdes.

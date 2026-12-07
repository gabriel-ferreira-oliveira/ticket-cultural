# Plano técnico da TV pública

## 1. Decisões

1. Motor de projeção puro em TypeScript, portado de `gerar_referencia_tv_plateia.mjs`.
2. Renderização em canvas 2:1 para suportar a animação de 1,4 s.
3. SSE no backend NestJS com registro de destaques em memória.
4. Evento demo atrás de `TV_DEMO`; evento real futuro.
5. Guichê demo autenticado em `/tv/guiche`.
6. Playlist pela seleção atual; união dos destaques para o amarelo.
7. Nenhuma gravação ou auditoria do destaque.

## 2. Frontend

- `core/tv/tv-projecao.ts`: projeção, geometria, ordenação, viewBox, câmeras e destaques.
- `core/tv/tv-playlist.ts`: playlist, assinatura da seleção, lado e texto da seleção.
- `core/tv/tv.service.ts`: EventSource, snapshot, mapa, destaque e ping; HTTP do guichê.
- `pages/tv/tv-canvas.component.*`: desenho no canvas com DPR e resize.
- `pages/tv/tv-page.component.*`: rota pública, playlist, transições, demo local, legenda e estados.
- `pages/tv/tv-guiche-demo.component.*`: casos de demonstração, publicação, renovação e limpeza.
- `app.routes.ts` e `app.html`: `/tv` sem shell e `/tv/guiche` autenticada.

## 3. Backend

- `tv/domain/politica-de-destaque.ts`: limites, TTL, LRU, união e seleção atual.
- `tv/application/use-cases/*`: consultar mapa público, destacar e remover.
- `tv/application/tv-stream.service.ts`: snapshot, destaque, mapa e ping.
- `tv/infrastructure/adapters/*`: evento demo, cenário demo e registro em memória.
- `tv/infrastructure/http/*`: controllers, DTO, mapper de erros.
- `common/events/publicador-de-mapa.*`: aviso de mudança de disponibilidade aos bloqueios.
- `assentos/consultar-mapa.use-case.ts`: `montarMapa` sem validação de evento.
- `packages/utils/src/contracts/tv.ts`: DTOs e constantes compartilhadas.

## 4. Testes

- Frontend: motor contra os checkpoints; playlist; serviço SSE; página; guichê demo.
- Backend: política; limitador; casos de uso; controller; stream SSE.
- Gates: testes, typecheck, build e lint dos dois apps e do pacote `@repo/utils`.

## 5. Riscos

| Risco | Mitigação |
|---|---|
| Evento/ocupação demo parecerem reais | selo “Demonstração”, `TV_DEMO=false` desliga e P-066 registra a dependência |
| SSE em memória não escalar | instância única, documentado |
| Canvas lento | medir no navegador; reduzir fps se necessário |
| Mapa 2D estreito | decisão de manter a referência |
| Vista de trás pequena | decisão de manter a referência, com anel e rodapé |

## 6. Definition of Done

- [x] Referência da plateia e checkpoints gerados.
- [x] Motor e playlist com testes.
- [x] Tela `/tv` e serviço SSE.
- [x] Backend com evento demo, SSE e destaque.
- [x] Guichê demo `/tv/guiche`.
- [x] Testes, typecheck, build e lint verdes.
- [x] README, arquitetura, rotas, pendências e documentação do pacote atualizados.

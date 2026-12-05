# ADR-006: Quality gates obrigatórios por fase

## Status

Aceito

## Data

28/11/2026

## Contexto

A baseline da Fase 0 mostrou:

- `pnpm typecheck` passando;
- `pnpm test` passando com 392 testes;
- `pnpm build` passando, com avisos não bloqueantes;
- lint inicial com 13 erros corrigíveis;
- script oficial de lint usando `--fix`, o que pode mascarar erros em CI;
- frontend sem script de lint próprio.

Sem gates objetivos, uma refatoração incremental pode acumular regressões silenciosas entre fases.

## Decisão

Toda fase da refatoração deve terminar com os seguintes gates verdes:

```bash
pnpm typecheck
pnpm --filter backend exec eslint "{src,apps,libs,test}/**/*.ts"
pnpm test
pnpm build
```

Regras:

- O lint de verificação **não** usa `--fix`; correções automáticas são permitidas localmente, mas o gate deve rodar limpo.
- Nenhum erro novo de typecheck, lint ou teste é aceitável.
- Avisos existentes devem ser registrados; novos avisos precisam de justificativa.
- A contagem de testes deve ser atualizada na documentação da fase.
- Mudanças de comportamento exigem teste que as descreva.
- O tipo `any` continua proibido.
- Commits seguem Conventional Commits e uma fase por commit lógico.

O frontend ainda não possui lint configurado; essa lacuna é conhecida e será tratada na Fase 8 (documentação e qualidade), sem bloquear as fases estruturais.

## Alternativas consideradas

### Rodar apenas os testes

- Prós: feedback mais rápido.
- Contras: não detecta erros de tipo, lint ou build.
- Rejeitada: os quatro gates já existem e são baratos.

### Aceitar avisos existentes indefinidamente

- Prós: evita trabalho imediato.
- Contras: normaliza degradação e esconde problemas novos.
- Rejeitada: avisos serão documentados e revisados na Fase 8.

### Exigir lint do frontend agora

- Prós: cobertura completa desde o início.
- Contras: adiciona configuração e correções fora do escopo estrutural da Fase 0.
- Rejeitada: fica para a fase de qualidade, explicitamente registrada.

## Consequências

- Cada fase tem um critério de conclusão verificável.
- O feedback é mais lento que rodar só testes, mas evita regressões estruturais.
- A suíte e a documentação de baseline precisam ser mantidas atualizadas.
- A dívida de lint do frontend fica visível, não esquecida.

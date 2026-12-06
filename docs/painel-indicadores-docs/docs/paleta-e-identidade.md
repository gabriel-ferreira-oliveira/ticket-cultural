# Paleta e identidade visual do Ticket Cultural

Status: **pesquisa e proposta registradas em 06/12/2026; nada aplicado ao código.**
Decisão pendente: identidade liderada pela SECULT ou co-branding formal com a UEG.

## 1. Contexto

O produto é o painel e a operação do **Ticket Cultural** para a **SECULT/Teatro Municipal**, com o Administrador da SECULT como persona principal. A UEG aparece no e-mail institucional do administrador e no nome provisório dos tokens (`--color-ueg-green-*`), mas não é a dona do produto segundo a especificação do CU03.

A interface atual usa:

- verde de ação `#006933` (tokens “UEG green”);
- navy de painel `#0b2f6b`;
- azul de dados `#2563c9`;
- fundo cinza-azulado `#eef2f8`;
- vermelho de logout e estados de erro.

O resultado é competente, mas genérico: parece um SaaS administrativo com um banner navy, não um produto da cultura goiana.

## 2. O que as marcas oficiais dizem

### UEG

O **Manual da Marca UEG** define a cor institucional como:

- **#1D2362** (RGB 29 35 98; CMYK 100 90 0 40);
- a marca só pode ser aplicada nesse azul, em preto ou em branco; outras cores não são permitidas;
- a tipografia da assinatura é a **Kelson Sans**.

Observação: o PNG oficial de download da marca usa `#00226B`, ligeiramente diferente do `#1D2362` do manual. O manual é a referência de especificação; o arquivo vetorial/PNG deve ser conferido antes de gerar assets.

Fonte: [Manual da Marca UEG](https://ueg.br/luziania/noticia/30663_nova_marca_da_ueg_download_e_manual_de_identidade_visual_) (publicado em 2017; se houver manual mais recente, ele prevalece).

### SECULT Goiás

O lockup oficial positivo da Secretaria de Estado da Cultura usa como cor dominante do texto **#117871** (teal institucional), com o brasão em azul, verde, amarelo e vermelho. As cores do brasão são heráldicas e não devem virar cores de interface.

Fonte: [Logotipos e mídias da SECULT](https://goias.gov.br/cultura/logotipos-e-midias) e [aplicação de logomarcas FAC](https://goias.gov.br/cultura/fundo-de-arte-e-cultura/aplicacao-de-logomarcas-fac). O `#117871` foi amostrado do PNG oficial “Brasao-Colorido-1.png”; confirmar com o manual de marca antes de oficializar o token.

### Conclusão

- O verde atual **não é** a cor oficial da UEG (que é o azul `#1D2362`).
- O navy do painel **não é** o azul oficial da UEG nem o teal da SECULT.
- O teal da SECULT está ausente da interface.
- Se a identidade for da SECULT, o teal `#117871` é o sinal institucional mais forte.
- Se houver co-branding UEG, o azul `#1D2362` entra como tinta institucional, não como segundo acento de ação.

## 3. Proposta recomendada: “cortina, programa e bilheteria”

Paleta liderada pela SECULT, com um único acento de ação (teal) e um único acento quente (latão) para o período atual.

| Token | Hex | Uso |
| --- | --- | --- |
| `brand` | `#117871` | Ação primária, aba/período selecionado, série atual |
| `brand-strong` | `#0A4F4A` | Faixa escura do cabeçalho, estado pressed |
| `brand-soft` | `#E4F1EE` | Fundo de seleção e destaque institucional |
| `ink` | `#1F2A2A` | Texto principal |
| `muted` | `#5C6B67` | Texto secundário |
| `paper` | `#F6F1E7` | Fundo da página |
| `surface` | `#FFFCF6` | Cards e superfícies |
| `border` | `#E2D9C8` | Hairlines |
| `highlight` | `#B07A3A` | Latão: período atual, marcação “parcial”, detalhe de destaque |
| `highlight-soft` | `#F3E6D2` | Fundo de aviso/parcial |
| `data-muted` | `#7A8B86` | Série do ano anterior, linhas auxiliares |
| `danger` | `#A33A32` | Erro; nunca como botão permanente de logout |
| `warning` | `#8A5A12` | Texto de aviso sobre `#FBF0D9` |
| `info` | `#2F6F8F` | Texto informativo sobre `#EEF6FA` |

### Contraste medido (WCAG)

| Combinação | Razão | Uso permitido |
| --- | ---: | --- |
| branco sobre `#117871` | 5,32:1 | texto normal, botões |
| `#117871` sobre `#F6F1E7` | 4,72:1 | texto normal |
| branco sobre `#0A4F4A` | 9,42:1 | cabeçalho e faixa escura |
| `#1F2A2A` sobre `#F6F1E7` | 13,11:1 | texto principal |
| `#5C6B67` sobre `#F6F1E7` | 4,97:1 | texto secundário |
| `#B07A3A` sobre `#F6F1E7` | 3,28:1 | **apenas** graphic objects/texto grande; não usar em texto pequeno |
| `#8A5A12` sobre `#FBF0D9` | 5,23:1 | aviso |
| `#A33A32` sobre `#FFF1F1` | 5,95:1 | erro |
| `#7A8B86` sobre `#FFFCF6` | 3,50:1 | linhas de gráfico, não texto |
| branco sobre `#1D2362` | 14,30:1 | co-brand UEG |

### Regras de uso

1. **Um acento de ação.** Teal é a única cor de botão primário e de estado selecionado. O verde florestal atual sai.
2. **Latão não é botão.** É régua, marcador de período, ícone de “parcial” ou detalhe de um KPI. Texto pequeno em latão não passa em contraste.
3. **Papel, não cinza-azulado.** O fundo quente `#F6F1E7` e as superfícies `#FFFCF6` tiram o ar de template SaaS. O navy do painel pode virar `#0A4F4A`.
4. **Dados em teal, não em azul SaaS.** A série atual usa `#117871`; a anterior, `#7A8B86` tracejada. O latão marca somente o ponto/período em foco.
5. **Vermelho não é marca.** “Sair” deve ser uma ação discreta (texto/ghost), não um bloco vermelho permanente; vermelho fica reservado para erro e destruição.
6. **Sem gradientes, glows ou glassmorphism.** A profundidade vem de papel, hairlines e uma faixa escura.
7. **Uma fonte de display.** Kelson Sans (UEG) se houver licença web; para materiais da SECULT, usar a fonte oficial do manual da SECULT/Governo de Goiás. O corpo fica em uma sans neutra com números tabulares. A `Inter` declarada hoje não é carregada.

### Se houver co-branding UEG

- Use `#1D2362` na faixa escura/cabeçalho e no texto institucional.
- Mantenha `#117871` como único acento de ação.
- Não use o verde atual: ele não representa nenhuma das duas marcas.

## 4. Composição para sair do SaaS genérico

- A **lista de eventos** é o eixo (livro-caixa da bilheteria), mais larga que o gráfico.
- O cabeçalho é uma faixa escura única; os cards internos deixam de parecer um app dentro de outro app.
- KPIs compactos, com números em Kelson/display e legendas pequenas em sans.
- A hachura de “parcial” e uma régua de latão no período atual viram a assinatura visual, sem ilustrar cortina, máscara ou dourado de folheto.
- Estados de erro/aviso continuam semânticos e acessíveis; não entram no sistema de acento.

## 5. Decisão necessária

1. **SECULT lidera** (recomendado): teal `#117871` como marca/ação; papel quente; latão; o azul UEG só aparece se a UEG for formalmente co-brand.
2. **UEG co-brand**: azul `#1D2362` no cabeçalho/ink; teal como ação; sem verde.

Depois da escolha, os tokens `dashboard-tokens.css` e o tema global (`styles.css`) podem ser migrados em um único commit de identidade, com verificação de contraste e Lighthouse.

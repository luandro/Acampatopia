# Design System — LabLab / Acampatopia

---

## 1. Quem usa e onde

### As pessoas

**Dona Maria, 62 anos, agricultora.** Usa um Android basico (tela de 5.5", resolucao 720p, ~150 DPI). De manha cedo, no sol, quer ver a agenda do dia pra saber se tem roda de sementes. Usa oculos pra leitura. Os dedos sao grossos e calejados. Se o texto for pequeno demais ou o botao apertado demais, ela desiste e pede pro neto.

**Lucas, 28 anos, programador.** iPhone recente, tela boa. Usa o app no galpao (sombra) e no campo (sol direto). Digita rapido, espera que tudo funcione. Nao tem problemas de visao, mas se a hierarquia visual for fraca ele perde tempo procurando informacao.

**Ana, 45 anos, artesa.** Android medio, usa oculos pra leitura. Maos frequentemente sujas de argila. Quer registrar ideias rapido (notas, momentos) sem ter que mirar em alvos pequenos. Le devagar no celular — precisa de entrelinhas generosas.

**Carlos, 58 anos, marceneiro.** Celular antigo, tela pequena. Quer ver onde acontecem as atividades e quem participa. Nao tem paciencia pra interfaces confusas — se nao entender em 2 segundos, fecha.

### O contexto

- **Sol direto na tela**: contraste precisa ser alto. Cinzas claros somem. Titulos precisam gritar.
- **Maos ocupadas/sujas**: alvos de toque precisam ser generosos (minimo 36px). Nada de links de 8px.
- **Atencao dividida**: a pessoa esta conversando, andando, segurando ferramenta. A hierarquia visual precisa comunicar a informacao principal num relance.
- **Telas modestas**: muitos aparelhos tem 375px de largura ou menos, com ~150 DPI. Fontes mono abaixo de 10px viram borroes nesses displays.
- **Conexao instavel**: nada depende de carregar fontes externas. Fontes do sistema (San Francisco, Roboto) sao otimizadas pra cada plataforma.

### O que da errado hoje

- Textos de 7.5–9px que **ninguem le** — badges "oficial", labels de dia, overlines. Dona Maria nem tenta.
- Titulos de card (14px) quase do mesmo tamanho que o corpo (12px) — Lucas precisa prestar atencao pra distinguir. Sob sol, impossivel.
- Section labels variam de 8px a 11px sem padrao — parece desorganizado.
- 15+ cores hardcoded espalhadas pelo codigo — se precisarmos ajustar contraste, sao 15 arquivos pra mexer.
- Espacamentos pulam entre 20px e 24px na mesma pagina — o olho sente a inconsistencia mesmo sem saber explicar.

---

## 2. Diagnostico visual

### 2.1 Hierarquia tipografica fraca

**O que Dona Maria ve**: um card de atividade onde titulo e meta parecem iguais. Ela tem que parar, apertar os olhos, e ler tudo pra achar o nome da atividade.

O problema tecnico: titulos de card usam 14px e meta usa 12px — diferenca de 2px. Pra criar hierarquia perceptivel a 40cm de distancia com sol na tela, o salto precisa ser de pelo menos 20–25%.

```
Hoje:
  Roda de Sementes     14px ━━━━━━━━━━━━━━
  Seg · 10:00 · Sala 2  12px ━━━━━━━━━━━━   (diferenca: 2px, 17%)

Proposta:
  Roda de Sementes     15px ━━━━━━━━━━━━━━━
  Seg · 10:00 · Sala 2  12px ━━━━━━━━━━━━   (diferenca: 3px, 25%)
```

Parece pouco, mas 1px a mais no titulo + o peso 600 criam uma separacao que funciona no sol.

Esse padrao se repete em todo o app:
- **PostCard**: texto 14px, autor 12px — diferenca de 2px
- **ConversationRow**: nome 15px, ultima msg 14px — diferenca de 1px (quase igual!)
- **PersonCard**: nome 15px, bio 13px — 2px (ok, mas no limite)

### 2.2 Textos pequenos demais

**Por que isso afeta quem usa oculos**: fontes mono em 8–9px sao especialmente dificeis porque cada caractere ocupa o mesmo espaco, reduzindo a definicao visual. Em telas de 150 DPI, uma fonte mono de 8px tem caracteres de ~1.5mm de altura. O minimo legivel pra oculos de leitura e ~2mm, que corresponde a 10px.

Ofensores atuais:
- DayPills weekday: **8px** — Ana nao consegue ler "SEG" sem forcar
- Rodas officialBadge: **7.5px** — literalmente ilegivel pra metade do publico
- PostCard badges (AGORA, AVISO): **9px** — badges de atencao que ninguem percebe
- Section labels: variam entre **8px e 11px** — inconsistente e no limite

**Decisao: minimo absoluto de 10px em todo o app.** Nenhum texto visivel ao usuario pode estar abaixo disso.

### 2.3 Espacamentos sem ritmo

**O que Carlos percebe**: algo esta "torto" mas nao sabe dizer o que. O conteudo parece pular entre secoes porque a margem esquerda muda.

Padding horizontal de pagina hoje:
- Agenda: 20px
- TopBar: 24px
- Gente tabs: 24px
- Registros: 20px
- Atividade: 24px
- RodaDetalhe: 20px

Essa alternancia 20/24px faz a margem esquerda "respirar" diferente entre secoes — desconfortavel.

Gaps internos sao piores: 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14px — mais de 20 valores sem escala.

### 2.4 Cores hardcoded

15+ cores espalhadas em hex/rgba sem tokens. O pior caso: o verde de reference pills (`#E8EFE5` / `#5E7A5E`) aparece em 3 arquivos, ~11 instancias. Se precisarmos ajustar esse verde pra melhorar contraste (feedback real de quem testa ao sol), sao 11 edits.

Outros: roxo `#8B6E99` sem token, verde sync `#5a9e6a` hardcoded, branco `#fff` em vez de `var(--white)`.

### 2.5 Componentes visuais duplicados

**Tag pills de topico** — 7 implementacoes, cada uma com tamanho, padding e radius diferentes:

```
PersonCard:    mono 10px, padding 2px 7px,  radius 9px
Pessoa:        body 12px, padding 5px 14px, radius 8px
Topico:        mono 10px, padding 1px 6px,  radius 6px
Rodas:         mono 10px, padding 2px 7px,  radius 9px
Atividade:     body 12px, padding 3px 10px, radius 8px
PostCard:      body 10px, padding 3px 9px,  radius 10px
```

Todas representam "uma tag de topico" mas parecem levemente diferentes. Pro usuario isso e ruido visual — pra manutencao, um pesadelo.

**Section labels** (overline mono uppercase) — 6 implementacoes de 8px a 11px. Deveria ser 1 classe reutilizavel.

---

## 3. Decisoes de design

### 3.1 Escala tipografica

**Problema**: 17 tamanhos de fonte espalhados, sem saltos claros entre niveis.

**Para quem importa**: todos — mas especialmente Dona Maria e Carlos, que precisam entender a hierarquia num relance.

**Decisao**: consolidar para 9 niveis com saltos perceptiveis.

```
30px  ━━━━━━━━━━━  Display (tela de entrada)
24px  ━━━━━━━━━    Titulo de pagina
20px  ━━━━━━━      Titulo secundario
17px  ━━━━━━       Titulo de card — NOVO
15px  ━━━━━        Nomes, inputs, corpo enfatizado
14px  ━━━━         Corpo de texto padrao
12px  ━━━          Meta, timestamps, subtexto
11px  ━━           Captions, hints, nav labels
10px  ━            Overline mono, badges minimos
```

**Por que 17px pra titulo de card?** Porque entre 15px (nomes) e 20px (titulos de secao) tem um buraco. Titulos de card precisam se destacar do corpo sem virar heading de pagina. 17px sobre 12px de meta = 42% maior — hierarquia obvia ate no sol.

**Por que 14px de base e nao 15-16px?** Porque 14px com San Francisco/Roboto ja e legivel. O problema nunca foi o corpo — era que os titulos nao se destacavam dele. Subir a base forcaria tudo a subir junto, sem ganho real.

**O que muda na pratica:**

| Elemento | Antes | Depois | Por que |
|----------|-------|--------|---------|
| ActivityCard titulo | 14px | 15px | Destaca do meta (12px) — 25% maior |
| DayPills weekday | 8px | 10px | Dona Maria consegue ler |
| Rodas officialBadge | 7.5px | 10px | Legivel em qualquer tela |
| PostCard nowBadge | 9px | 10px | Badge de atencao precisa ser visto |
| Section labels (todos) | 8–11px | 10px | Consistencia + legibilidade |
| Rodas personalTitle | 14.5px | 15px | Elimina valor quebrado |
| ProximasBanner label | 12.5px | 12px | Elimina valor quebrado |
| Topico titulo | 22px | 24px | Consistente com outros titulos de pagina |
| RodaDetalhe headerTitle | 21px | 22px | Arredondado, mais respiro |

### 3.2 Tamanho minimo: 10px

**Problema**: textos de 7.5–9px que ninguem le.

**Para quem importa**: Dona Maria, Carlos, Ana — qualquer pessoa com mais de 40 anos ou tela modesta.

**Decisao**: nenhum texto visivel abaixo de 10px. Fontes mono abaixo disso viram borroes em telas de 150–170 DPI. Isso nao e teoria — e o que acontece num Moto G ou Samsung A-series, que sao os celulares mais comuns no Brasil.

### 3.3 Line-heights

**Problema**: line-heights inconsistentes. Posts longos precisam de mais respiro, titulos precisam de menos.

**Para quem importa**: Ana, que le devagar no celular e precisa de entrelinhas confortaveis.

**Decisao**: 5 tokens com proposito claro.

| Token | Valor | Quando usar | Por que |
|-------|-------|-------------|---------|
| `--leading-tight` | 1.15 | Titulos display (30px+) | Titulos grandes ficam "abertos" demais com line-height normal |
| `--leading-heading` | 1.25 | Titulos de pagina e secao | Compactos mas respiraveis |
| `--leading-snug` | 1.35 | Texto em cards | Legivel mas economiza espaco vertical — cards precisam caber na tela |
| `--leading-normal` | 1.5 | Corpo padrao | Default do body — confortavel pra leitura corrida |
| `--leading-relaxed` | 1.6 | Posts longos, descricoes | Maximo conforto — Ana lendo um relato longo no feed |

### 3.4 Espacamento: padrao 20px

**Problema**: padding horizontal alterna entre 20px e 24px sem logica.

**Para quem importa**: Carlos, que sente que "algo esta torto" sem saber explicar.

**Decisao**: padronizar em 20px (`--page-pad-x`).

**Por que 20px e nao 24px?** Numa tela de 375px: `375 - 2*20 = 335px` uteis. Com 24px: `375 - 2*24 = 327px`. Sao 8px a mais de conteudo — num card de atividade, e a diferenca entre o titulo caber em 1 linha ou quebrar em 2.

Escala de espacamento:
```
2   4   8   12   16   20   24   32   40
·   ·   ·    ·    ·    ·    ·    ·    ·
2xs xs  sm   md  base  lg   xl  2xl  3xl
```

**Por que 12px novo?** E o valor mais usado no app pra padding interno de cards (ActivityCard, PostCard, Dropdown, PersonCard). Sem token, cada componente hardcoda "12" ou "14" sem referencia.

### 3.5 Cores tokenizadas

**Problema**: 15+ cores hardcoded — impossivel ajustar contraste de forma coerente.

**Para quem importa**: todos, porque contraste ruim afeta todo mundo ao sol. Mas especialmente importante pra poder iterar rapido se o feedback do campo disser "esse verde nao funciona".

**Decisao**: tokenizar em 3 grupos.

**Grupo 1 — Verde de referencia** (11 instancias):
```css
--ref-bg: #E8EFE5;         /* fundo dos pills de referencia */
--ref-fg: #5E7A5E;         /* texto dos pills de referencia */
--ref-bg-active: #DCE6D8;  /* estado :active */
```
Nota: esses verdes sao intencionalmente mais neutros que `--leaf-bg`/`--leaf` — nao competem com botoes de acao.

**Grupo 2 — Roxo** (Dropdown + CadernoFilterBar):
```css
--purple: #8B6E99;
--purple-bg: rgba(139,110,153,0.15);
```

**Grupo 3 — Borders semanticos**:
```css
--red-border: rgba(191, 78, 58, 0.2);
--clay-border: rgba(198, 125, 74, 0.25);
--leaf-border: rgba(74, 124, 89, 0.27);
```

### 3.6 Border-radius: de 14 valores pra 6

**Problema**: o app usa 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 20, 24px de radius. Cada componente escolhe "o que parece bom" sem referencia.

**Para quem importa**: manutencao — mas tambem consistencia visual. Quando pills de topico tem 6px num lugar e 10px noutro, o cerebro registra "isso e diferente" mesmo sem saber por que.

**Decisao**: 6 tokens.

| Token | Valor | Onde usar |
|-------|-------|-----------|
| `--radius-xs` | 6px | Badges, chips pequenos |
| `--radius-sm` | 8px | Botoes internos, dropdown items, tags |
| `--radius-md` | 12px | Cards, inputs, menus |
| `--radius-lg` | 16px | Containers grandes, overlays |
| `--radius-pill` | 10px | Pills de referencia, filtro |
| `--radius-full` | 9999px | Avatares, toggles |

**Mudanca principal**: `--radius-lg` sobe de 14px pra 16px. 14 e muito proximo de 12, nao cria diferenciacao. 16 cria uma separacao clara do `--radius-md` (12px).

### 3.7 Sombras: 4 tokens

**Problema**: sombras hardcoded em ~8 lugares com valores sutilmente diferentes.

**Para quem importa**: quem usa o app ao ar livre precisa de depth cues mais claros que num escritorio. Sob sol, sombras sutis demais desaparecem. Sob sombra, sombras fortes demais parecem pesadas.

**Decisao**: 4 niveis.

| Token | Valor | Onde usar |
|-------|-------|-----------|
| `--shadow-sm` | `0 1px 3px rgba(0,0,0,0.08)` | Toggles, knobs |
| `--shadow-md` | `0 4px 12px rgba(0,0,0,0.08)` | Cards flutuantes, popovers |
| `--shadow-lg` | `0 8px 24px rgba(0,0,0,0.1)` | Dropdowns, search suggestions |
| `--shadow-inset` | `inset 0 1px 2px rgba(0,0,0,0.05)` | Inputs pressionados, barras recuadas |

---

## 4. Tokens — referencia rapida

### Tipografia

| Token | Valor | Onde usar |
|-------|-------|-----------|
| `--text-3xl` | 30px | Display (onboard) |
| `--text-2xl` | 24px | Titulo de pagina |
| `--text-xl` | 20px | Titulo secundario |
| `--text-lg` | 17px | Titulo de card, subtitulo |
| `--text-md` | 15px | Nomes, inputs, corpo enfatizado |
| `--text-base` | 14px | Corpo de texto padrao |
| `--text-sm` | 12px | Meta, timestamps |
| `--text-xs` | 11px | Captions, nav labels |
| `--text-2xs` | 10px | Overline mono, badges minimos |

### Line-height

| Token | Valor | Onde usar |
|-------|-------|-----------|
| `--leading-tight` | 1.15 | Titulos display |
| `--leading-heading` | 1.25 | Titulos de pagina/secao |
| `--leading-snug` | 1.35 | Texto em cards |
| `--leading-normal` | 1.5 | Corpo padrao |
| `--leading-relaxed` | 1.6 | Posts longos, descricoes |

### Espacamento

| Token | Valor | Onde usar |
|-------|-------|-----------|
| `--space-2xs` | 2px | Micro gaps |
| `--space-xs` | 4px | Gap minimo entre elementos |
| `--space-sm` | 8px | Padding interno pequeno |
| `--space-md` | 12px | Padding interno de cards |
| `--space-base` | 16px | Gap padrao entre secoes |
| `--space-lg` | 20px | Padding de pagina |
| `--space-xl` | 24px | Separacao entre blocos |
| `--space-2xl` | 32px | Separacao grande |
| `--space-3xl` | 40px | Separacao maxima |
| `--page-pad-x` | 20px | Margem lateral de pagina |

### Cores (novos tokens)

| Token | Valor | Onde usar |
|-------|-------|-----------|
| `--ref-bg` | #E8EFE5 | Fundo de pills de referencia |
| `--ref-fg` | #5E7A5E | Texto de pills de referencia |
| `--ref-bg-active` | #DCE6D8 | :active state de ref pills |
| `--purple` | #8B6E99 | Cor principal roxa (dropdown, filtros) |
| `--purple-bg` | rgba(139,110,153,0.15) | Fundo roxo claro |
| `--red-border` | rgba(191,78,58,0.2) | Borders de announce |
| `--clay-border` | rgba(198,125,74,0.25) | Borders clay |
| `--leaf-border` | rgba(74,124,89,0.27) | Borders leaf |

### Border-radius

| Token | Valor | Onde usar |
|-------|-------|-----------|
| `--radius-xs` | 6px | Badges, chips |
| `--radius-sm` | 8px | Botoes, tags, dropdown items |
| `--radius-md` | 12px | Cards, inputs, menus |
| `--radius-pill` | 10px | Pills de referencia/filtro |
| `--radius-lg` | 16px | Containers grandes, overlays |
| `--radius-full` | 9999px | Avatares, toggles |

### Sombras

| Token | Valor | Onde usar |
|-------|-------|-----------|
| `--shadow-sm` | 0 1px 3px rgba(0,0,0,0.08) | Toggles, knobs |
| `--shadow-md` | 0 4px 12px rgba(0,0,0,0.08) | Cards flutuantes |
| `--shadow-lg` | 0 8px 24px rgba(0,0,0,0.1) | Dropdowns, overlays |
| `--shadow-inset` | inset 0 1px 2px rgba(0,0,0,0.05) | Inputs recuados |

---

## 5. Componentes reutilizaveis

### 5.1 Existentes (estao bons)

| Componente | Arquivo | Status |
|------------|---------|--------|
| Button | components/ui/Button.jsx | OK |
| Input | components/ui/Input.jsx | OK |
| Tag | components/ui/Tag.jsx | OK |
| Avatar | components/ui/Avatar.jsx | OK |
| Icon | components/ui/Icon.jsx | OK (33 icones) |
| Dropdown | components/ui/Dropdown.jsx | OK |
| TopBar | components/layout/TopBar.jsx | OK |
| BackButton | components/layout/BackButton.jsx | OK |
| Nav | components/layout/Nav.jsx | OK |
| AppShell | components/layout/AppShell.jsx | OK |
| SyncIndicator | components/ui/SyncIndicator.jsx | OK |
| BootstrapLoader | components/ui/BootstrapLoader.jsx | OK |
| ListRow | components/lists/ListRow.jsx | OK |
| SectionBlock | components/lists/SectionBlock.jsx | OK |

### 5.2 Candidatos a extracao (futuro)

**EmptyState** — 7 implementacoes com o mesmo proposito e estilos levemente diferentes. Um componente padronizaria:
```jsx
<EmptyState icon="search" message="Nenhuma pessoa encontrada" />
```

**SegmentedControl** — 5 implementacoes com logica de slider + wobble duplicada (~60 linhas cada). Candidato forte.

**SectionLabel** — classe utilitaria CSS (nao precisa ser componente JSX):
```css
.section-label {
  font-family: var(--font-mono);
  font-size: var(--text-2xs);
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: var(--ink-muted);
  margin-bottom: var(--space-sm);
}
```

**useClickOutside(ref, callback)** — 6+ paginas implementam o mesmo useEffect.

**useWobbleAnimation()** — 3 paginas calculam o delay do wobble pos-slide.

---

## 6. Roteiro de implementacao

### Fase 1: Tokens em tokens.css (aditivo, nada quebra)
Adicionar novos custom properties: tipografia, espacamento, cores, radius, sombras, line-heights. Manter aliases pra nao quebrar classes utilitarias existentes.

### Fase 2: Tipografia (maior impacto visual)
Subir titulos de card de 14→15px. Subir textos pequenos de 7.5–9px→10px. Padronizar section labels. Consistencia de titulos de pagina.

### Fase 3: Cores hardcoded → tokens
Reference pills, roxo, borders semanticos. `grep` deve retornar 0 resultados pra cores hardcoded.

### Fase 4: Espacamento + radius + sombras
Padding horizontal padronizado em 20px. Radius arredondados pra tokens. Sombras hardcoded → tokens.

### Fase 5: Componentes reutilizaveis (se aprovado)
EmptyState, SegmentedControl, SectionLabel, useClickOutside, useWobbleAnimation.

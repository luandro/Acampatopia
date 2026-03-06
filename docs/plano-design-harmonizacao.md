# Plano: Toque fino + Showcase do Design System

## Contexto

O design system ja teve uma primeira passada mecanica (tokens definidos, font-sizes ajustados, cores tokenizadas, sombras tokenizadas). Falta:
1. **Fase 1** — Passe de harmonizacao: ajustes finos pendentes (min 10px, radius, line-height, letter-spacing, spacing)
2. **Fase 2** — Tela temporaria de showcase do design system: mostra todos os tokens, componentes e opcoes visuais para o usuario decidir (ex: onde usar mono, variantes de radius, etc.)

---

# FASE 1 — Ajustes finos de harmonizacao

## A. Minimo 10px — ultimos escapados (8 edits)

| Arquivo | Classe | Antes | Depois |
|---------|--------|-------|--------|
| ProximasBanner.module.css | `.label` | 9px | `var(--text-2xs)` |
| ProximasBanner.module.css | `.sub` | 9px | `var(--text-2xs)` |
| PostCard.module.css | `.privateBadge` | 9px | `var(--text-2xs)` |
| Rodas.module.css | `.peopleMetaCompact` | 9px | `var(--text-2xs)` |
| NovaRoda.module.css | `.sectionPolicyLabel` | 9px | `var(--text-2xs)` |
| NovaRoda.module.css | `.customBadge` | 9px | `var(--text-2xs)` |
| NovaRoda.module.css | `.sectionSoonBadge` | 9px | `var(--text-2xs)` |
| RodaDetalhe.module.css | `.memberBadge` | 9px | `var(--text-2xs)` |

Nao mexer: PostCard `.miniAvatar` (8px emoji decorativo dentro de circulo 18px) e CadernoFilterBar `.fraseClear` (8px "x" decorativo).

## B. Border-radius — tokenizar sem arredondar mais (~18 edits)

Principio conservador: **nao aumentar nenhum raio**. Apenas tokenizar valores que ja batem com tokens, e ajustar outliers para o token mais proximo *sem aumentar*.

### Tokenizar valores que ja batem (sem mudanca visual)

| Arquivo | Classe | Valor | Token |
|---------|--------|-------|-------|
| PostCard.module.css | `.feedRefPill` | 10px | `var(--radius-pill)` |
| PostCard.module.css | `.feedRefMore` | 10px | `var(--radius-pill)` |
| NowBanner.module.css | `.item` | 10px | `var(--radius-pill)` |

### Tags/botoes: 9px → `var(--radius-sm)` (8px, reduz 1px)

| Arquivo | Classe |
|---------|--------|
| PersonCard.module.css | `.tag` |
| Rodas.module.css | `.tagChip` |
| Rodas.module.css | `.tagMore` |
| RodaDetalhe.module.css | `.infoTagChip` |

### Outliers pequenos → `var(--radius-xs)` (6px)

| Arquivo | Classe | Antes | Mudanca |
|---------|--------|-------|---------|
| ReferenceChip.module.css | `.chip` | 5px | +1px |
| Topico.module.css | `.sectionCount` | 5px | +1px |
| RodaDetalhe.module.css | `.registroActivity` | 5px | +1px |

### Outliers medios → token mais proximo sem aumentar

| Arquivo | Classe | Antes | Token | Valor |
|---------|--------|-------|-------|-------|
| Rodas.module.css | `.exploreEmoji` | 7px | `var(--radius-xs)` | 6px |
| RodaDetalhe.module.css | `.infoNodeEditBtn` | 7px | `var(--radius-xs)` | 6px |

### NAO mexer (manter como esta)

- PostCard `.card` (14px) — identidade visual atual, nao arredondar mais
- Composer `.collapsed` / `.root` (14px) — idem
- RodaDetalhe `.infoCard` / `.infoAdminBtn` (14px) — idem
- NowBanner `.wrap` (10px) — ja compacto, nao aumentar
- Rodas `.officialCard` (10px) — idem
- Rodas `.officialBadge` (3px) — badge retangular intencional
- RodaDetalhe inputs/botoes (valores variados) — manter para nao mudar UX

## C. Line-heights — aplicar tokens (8 edits)

| Arquivo | Classe | Antes | Depois | Token |
|---------|--------|-------|--------|-------|
| ActivityCard.module.css | `.title` | 1.3 | `var(--leading-snug)` | 1.35 |
| PostCard.module.css | `.text` | 1.6 | `var(--leading-relaxed)` | 1.6 |
| PostCard.module.css | `.textReply` | 1.5 | `var(--leading-normal)` | 1.5 |
| Composer.module.css | `.textarea` | 1.6 | `var(--leading-relaxed)` | 1.6 |
| Composer.module.css | `.replyInput` | 1.4 | `var(--leading-snug)` | 1.35 |
| PersonCard.module.css | `.name` | 1.25 | `var(--leading-heading)` | 1.25 |
| PersonCard.module.css | `.bio` | 1.3 | `var(--leading-snug)` | 1.35 |
| RodaDetalhe.module.css | `.headerTitle` | 1.2 | `var(--leading-heading)` | 1.25 |

Nota: 4 desses sao pura tokenizacao sem mudanca visual (1.6→1.6, 1.5→1.5, 1.25→1.25). Os que mudam de verdade sao: `.title` (+0.05), `.replyInput` (-0.05), `.bio` (+0.05), `.headerTitle` (+0.05) — todos imperceptiveis mas mais harmoniosos.

## D. Letter-spacing padronizado (4 edits)

Padrao: overlines mono uppercase usam 1.5px. Labels secundarios menores ficam em 0.5px (intencional).

| Arquivo | Classe | Antes | Depois |
|---------|--------|-------|--------|
| ProximasBanner.module.css | `.label` | 1px | 1.5px |
| PostCard.module.css | `.announceBadgeText` | 1px | 1.5px |
| CadernoFilterBar.module.css | `.searchResultGroupLabel` | 1px | 1.5px |
| ReferencePicker.module.css | `.groupLabel` | 1px | 1.5px |

## E. Espacamento — ajustes pontuais (3 edits)

| Arquivo | Classe | Antes | Depois | Por que |
|---------|--------|-------|--------|---------|
| ActivityCard.module.css | `.card` padding | 12px 14px | 12px 16px | 14 nao esta na escala, 16=--space-base |
| Rodas.module.css | `.officialCard` padding | 13px 14px | 12px 16px | Alinha com ActivityCard |
| PostCard.module.css | `.feedRefs` + `.refs` gap | 5px | 6px | 5 nao esta na escala |

---

# FASE 2 — Tela showcase do Design System

## Objetivo

Criar uma rota temporaria `/design` com uma pagina que exibe todo o design system de forma interativa. O usuario pode ver, comparar e decidir sobre opcoes visuais antes de aplicar no app.

## Secoes da tela

### 1. Tipografia
- Mostrar as 3 fontes lado a lado (`--font-body`, `--font-mono`, `--font-serif`) com texto de exemplo
- Escala de tamanhos (2xs a 3xl) com amostra visual
- **Opcoes interativas**: toggle para ver como ficaria usar mono em diferentes contextos (metadados, badges, timestamps, frases de filtro, bios)

### 2. Cores
- Paleta completa: bg, soil, leaf, clay, sand, ink (todos os tons), gold, red, blue, purple
- Cores semanticas: ref-bg/fg, borders
- Contraste: cada cor sobre fundo claro e escuro

### 3. Espacamento
- Escala visual (2xs a 3xl) com barras proporcionais
- Padding de pagina (page-pad-x)

### 4. Border-radius
- Escala visual: xs(6) → sm(8) → pill(10) → md(12) → lg(16) → full
- Cards de exemplo com cada nivel de radius aplicado

### 5. Sombras
- sm, md, lg, inset — cada uma num card de exemplo

### 6. Line-heights
- Paragrafos de exemplo com cada token (tight, heading, snug, normal, relaxed)

### 7. Componentes em contexto
- Mini-exemplos dos componentes reais: Button, PostCard, ActivityCard, PersonCard, Composer (collapsed/expanded), ReferenceChip, Dropdown, Tag
- Mostrar variantes de cada um

### 8. Fonte mono — explorador
- Secao dedicada para testar `--font-mono` em diferentes elementos:
  - Frase de filtro (atual)
  - Timestamps/datas
  - Badges de tipo (nota/momento/ideia)
  - Bio de pessoa
  - Titulo de atividade
  - Cada opcao com toggle on/off para comparar visual

## Implementacao

- **Arquivo**: `client/src/pages/DesignShowcase.jsx` + `DesignShowcase.module.css`
- **Rota**: adicionar em `main.jsx` como `/design` (sem nav, acesso direto)
- Reutilizar componentes reais (Button, PostCard, etc.) com dados mock
- Nao importar hooks de dados — tudo estatico/mock
- Secoes colapsaveis para nao ficar muito longo

---

## Arquivos a modificar

### Fase 1 (13 arquivos CSS)

1. `client/src/components/agenda/ActivityCard.module.css` — line-height, padding
2. `client/src/components/agenda/ProximasBanner.module.css` — font-size, letter-spacing
3. `client/src/components/agenda/NowBanner.module.css` — radius (tokenizar)
4. `client/src/components/registros/PostCard.module.css` — line-height, letter-spacing, font-size, gap, radius (tokenizar pills)
5. `client/src/components/registros/Composer.module.css` — line-height
6. `client/src/components/registros/ReferenceChip.module.css` — radius
7. `client/src/components/registros/CadernoFilterBar.module.css` — letter-spacing
8. `client/src/components/registros/ReferencePicker.module.css` — letter-spacing
9. `client/src/components/gente/PersonCard.module.css` — radius, line-height
10. `client/src/pages/Rodas.module.css` — radius, font-size, padding
11. `client/src/pages/RodaDetalhe.module.css` — radius (~6 edits), line-height, font-size
12. `client/src/pages/NovaRoda.module.css` — font-size (3)
13. `client/src/pages/Topico.module.css` — radius

### Fase 2 (2 arquivos novos + 1 edit)

14. `client/src/pages/DesignShowcase.jsx` — novo
15. `client/src/pages/DesignShowcase.module.css` — novo
16. `client/src/main.jsx` — adicionar rota `/design`

---

## Verificacao

### Fase 1
1. `npm run dev` — navegar Agenda, Registros, Rodas, Gente, Atividade, Pessoa, Topico, NovaRoda, RodaDetalhe em viewport 375px
2. Verificar em 320px que ActivityCard e officialCard nao cortam texto
3. Confirmar que nenhum texto visivel esta abaixo de 10px (exceto emojis decorativos)
4. Confirmar que border-radius nao mudou visivelmente nos cards principais (PostCard, Composer, NowBanner, officialCard)

### Fase 2
5. Acessar `/design` no browser — todas as secoes renderizam sem erro
6. Secao de tipografia mostra as 3 fontes com todos os tamanhos
7. Secao de fontes mono mostra toggles funcionais para comparar visual
8. Componentes reais (PostCard, ActivityCard, etc.) renderizam com dados mock

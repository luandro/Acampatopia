# Design System — Guia para agentes de codigo

Este documento e obrigatorio para qualquer agente (IA) que for escrever ou modificar CSS/JSX no LabLab.
Referencia visual viva: pagina `/design` no app (`client/src/pages/DesignShowcase.jsx`).
Tokens definidos em: `client/src/styles/tokens.css`.

---

## Regra principal

**Todo valor visual deve vir de um token.** Se nao existe token para o que voce precisa, pergunte ao usuario antes de inventar um valor. Nao use hex, rgba, px avulso, ou duracao hardcoded.

---

## Checklist obrigatoria antes de considerar CSS pronto

### Cores
- [ ] Zero hex (`#abc123`) fora de `tokens.css`
- [ ] Zero `rgba()` fora de `tokens.css`
- [ ] Texto usa `--ink` / `--ink-soft` / `--ink-muted` / `--ink-light` ou cor semantica (`--leaf`, `--red`, etc.)
- [ ] Backgrounds usam `var(--bg)`, `var(--white)`, `var(--sand)`, ou um `*-bg` semantico

### Tipografia
- [ ] `font-size` usa `var(--text-*)` — escala: 10, 11, 12, 14, 15, 17, 20, 24, 30
- [ ] Nenhum texto visivel abaixo de **10px** (minimo absoluto)
- [ ] `font-family` via `var(--font-body)`, `var(--font-serif)`, ou `var(--font-mono)`
- [ ] `line-height` usa `var(--leading-*)` — tight(1.15), heading(1.25), snug(1.35), normal(1.5), relaxed(1.6)

### Espacamento
- [ ] `padding`, `margin`, `gap` usam a escala: **2, 4, 8, 12, 16, 20, 24, 32, 40**
- [ ] Nada de 5px, 7px, 9px, 11px, 13px, 15px, 17px, 18px, 19px avulsos
- [ ] Padding lateral de pagina = 20px (`--page-pad-x`)

### Forma
- [ ] `border-radius` usa `var(--radius-*)` — xs(6), sm(8), pill(10), md(12), lg(16), full(9999)
- [ ] `box-shadow` usa `var(--shadow-*)` ou nenhuma — cards NAO tem sombra, so borda
- [ ] Bordas de card: `1px solid var(--sand)`

### Motion
- [ ] `transition-duration` usa `var(--motion-duration-*)`
- [ ] `transition-timing-function` usa `var(--motion-ease-*)`
- [ ] Nenhum `transition: all` — especificar propriedades
- [ ] Press feedback: `scale(0.99x)` com `--motion-duration-press-in` / `press-out`

### Estrutura
- [ ] CSS Modules (`.module.css`), nunca inline styles
- [ ] Usar componentes UI existentes (Button, Input, Tag, Avatar, Icon, Dropdown) em vez de recriar

---

## Anti-padroes — nao fazer isso

| Errado | Certo |
|---|---|
| `color: #8A8278` | `color: var(--ink-muted)` |
| `font-size: 13px` | `var(--text-sm)` (12px) ou `var(--text-base)` (14px) |
| `border-radius: 9px` | `var(--radius-sm)` (8px) |
| `padding: 15px` | `16px` / `var(--space-base)` |
| `gap: 5px` | `4px` / `var(--space-xs)` |
| `box-shadow: 0 2px 8px rgba(0,0,0,0.1)` | `var(--shadow-md)` |
| `transition: all 0.2s ease` | `transition: transform var(--motion-duration-base) var(--motion-ease-standard)` |
| `font-family: monospace` | `var(--font-mono)` |
| `background: #f5f5f5` | `var(--bg)` |
| `style={{ color: 'red' }}` | Classe CSS com `color: var(--red)` |

---

## Excecoes ja aceitas (nao precisam de aprovacao)

- PostCard / Composer: `border-radius: 14px` (historico, entre md=12 e lg=16)
- Dimensoes fixas de elementos: `width: 22px` para badge de tipo, `44px` para avatar, etc.
- `margin-left: -5px` para sobreposicao de mini avatars
- `opacity` para estados: 0.35 (past), 0.5 (icones secundarios)
- `letter-spacing: -0.3px` no titulo serif do TopBar
- `width`, `height`, `min-width`, `max-width` especificos de layout
- `translateX`, `translateY`, `scale` em animacoes/transforms

---

## Quando sair do sistema

Se precisar de um valor que nao existe nos tokens:

1. **Perguntar ao usuario** antes de usar
2. Se aprovado, documentar com comentario no CSS: `/* excecao aprovada: ... */`
3. Se o mesmo valor aparecer em 3+ lugares, propor que vire token

---

## Referencia rapida de tokens

### Cores por grupo

| Grupo | Tokens |
|---|---|
| Fundo | `--bg`, `--white` |
| Terra | `--soil`, `--soil-mid` |
| Areia | `--sand`, `--sand-mid` |
| Tinta | `--ink`, `--ink-soft`, `--ink-muted`, `--ink-light` |
| Folha | `--leaf`, `--leaf-soft`, `--leaf-bg` |
| Argila | `--clay`, `--clay-light` |
| Semanticas | `--gold`, `--gold-bg`, `--red`, `--red-bg`, `--blue`, `--blue-bg`, `--purple`, `--purple-bg` |
| Referencia | `--ref-bg`, `--ref-fg` |
| Borders | `--red-border`, `--clay-border`, `--leaf-border` |

### Fontes — quando usar cada

| Font | Usar em | NAO usar em |
|---|---|---|
| `--font-serif` | Titulos de pagina (h1), titulos de secao | Corpo, labels, badges |
| `--font-body` | Todo o resto | — |
| `--font-mono` | Labels, badges, timestamps, filtros, overlines | Corpo, titulos, nomes, bios |

### Motion — 3 modos

| Token | Normal | More | Off |
|---|---|---|---|
| press-in | 90ms | 90ms | 1ms |
| press-out | 140ms | 140ms | 1ms |
| fast | 140ms | 140ms | 1ms |
| base | 200ms | 235ms | 1ms |
| slow | 280ms | 340ms | 1ms |
| lens-slide | 128ms | 150ms | 1ms |
| wobble | 400ms | 700ms | 1ms |
| pulse | 280ms | 430ms | 1ms |

### Chips de relacao — semantica

| Tipo | Background | Texto/icone |
|---|---|---|
| atividade, pessoa | `--ref-bg` | `--ref-fg` |
| espaco | `--purple-bg` | `--purple` |
| roda | `--red-bg` | `--red` |
| topico | `--sand` | `--soil-mid` |

Badge de urgencia (`agora`, `aviso`): usar pill compacta vermelha, com texto claro, em vez de lavar o card inteiro de vermelho.

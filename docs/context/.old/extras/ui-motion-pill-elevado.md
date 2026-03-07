# UI Motion: Pill Elevado (Opcional)

## Objetivo
Guardar um estilo de pill/slider com relevo visual para casos em que a UI precisa de destaque extra.

Esse estilo **nao deve ser padrao global**. Ele e um recurso pontual para momentos de foco.

## Receita visual (base)
Use no elemento de highlight/plate:

```css
border: 1.5px solid rgba(61, 46, 31, 0.08);
box-shadow:
  0 1px 4px rgba(0, 0, 0, 0.08),
  0 1px 0 rgba(255, 255, 255, 0.6) inset;
```

## Quando usar
- Destaque de selecao primaria em contexto denso.
- Componentes com pouco contraste de cor, onde o estado ativo precisa "saltar".
- Estados de onboarding ou walkthrough, com foco didatico.

## Quando evitar
- Tabs e filtros de uso constante, quando a interface deve parecer mais plana e discreta.
- Telas ja muito carregadas de sombras/cartoes.
- Qualquer lugar onde o relevo passe sensacao de botao "flutuando" sem necessidade.

## Nota de consistencia
Antes de aplicar, validar se o efeito conversa com o modo de animacoes ativo:
- `Normal`: usar com moderacao.
- `Mais`: pode combinar melhor com wobble mais evidente.
- `Sem`: nao aplicar movimento adicional.

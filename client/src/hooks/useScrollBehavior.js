import { useCallback, useRef, useState } from 'react';

/**
 * Detecta direção de scroll e estado colapsado com histerese simples,
 * evitando flicker em micro-movimentos.
 */
export function useScrollBehavior({
  threshold = 10,
  topOffset = 12,
  collapseOffset = 56,
  minOverflow = 84,
  collapseViewportGain = 48,
} = {}) {
  const [collapsed, setCollapsed] = useState(false);
  const [direction, setDirection] = useState('up');
  const lastYRef = useRef(0);

  const onScroll = useCallback((e) => {
    const container = e.currentTarget;
    const y = container?.scrollTop ?? 0;
    const scrollHeight = container?.scrollHeight ?? 0;
    const clientHeight = container?.clientHeight ?? 0;
    const overflow = Math.max(0, scrollHeight - clientHeight);
    // Quando a navbar esconde, a viewport útil cresce. Exigimos um "buffer" de
    // overflow antes de colapsar para evitar toggle imediato (efeito pulo).
    const requiredOverflow = collapsed ? minOverflow : (minOverflow + collapseViewportGain);
    const canCollapse = overflow > requiredOverflow;

    const lastY = lastYRef.current;
    const delta = y - lastY;
    const absDelta = Math.abs(delta);
    lastYRef.current = y;

    // Evita "pulo" em listas curtas: não colapsar se não houver overflow suficiente.
    if (!canCollapse) {
      if (y <= topOffset || (collapsed && delta < -threshold)) {
        setCollapsed(false);
      }
      if (!collapsed || delta <= 0) setDirection('up');
      return;
    }

    if (y <= topOffset) {
      setCollapsed(false);
      setDirection('up');
      return;
    }

    if (absDelta < threshold) return;

    if (delta > 0) {
      setDirection('down');
      if (y > collapseOffset) setCollapsed(true);
      return;
    }

    setDirection('up');
    setCollapsed(false);
  }, [threshold, topOffset, collapseOffset, minOverflow, collapseViewportGain, collapsed]);

  const expand = useCallback(() => {
    setCollapsed(false);
  }, []);

  const reset = useCallback(() => {
    setCollapsed(false);
    setDirection('up');
    lastYRef.current = 0;
  }, []);

  const sync = useCallback((scrollTop) => {
    lastYRef.current = Math.max(0, Number(scrollTop) || 0);
  }, []);

  return {
    collapsed,
    direction,
    onScroll,
    expand,
    reset,
    sync,
  };
}

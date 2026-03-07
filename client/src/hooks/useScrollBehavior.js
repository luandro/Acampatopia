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
  expandOffset = null,
  expandTravel = null,
} = {}) {
  const [collapsed, setCollapsed] = useState(false);
  const [direction, setDirection] = useState('up');
  const lastYRef = useRef(0);
  const collapsedPeakYRef = useRef(0);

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
    const resolvedExpandOffset = expandOffset ?? Math.max(topOffset + threshold, collapseOffset - 24);
    const resolvedExpandTravel = expandTravel ?? Math.max(36, threshold * 4);
    if (collapsed && delta > 0) {
      collapsedPeakYRef.current = Math.max(collapsedPeakYRef.current, y);
    }
    const travelledUpSincePeak = Math.max(0, collapsedPeakYRef.current - y);

    if (y <= topOffset) {
      setCollapsed(false);
      collapsedPeakYRef.current = 0;
      setDirection('up');
      return;
    }

    // Evita loop de colapsa/expande quando mudanças de layout reduzem overflow durante o gesto.
    if (!canCollapse) {
      // Em listas curtas após colapsar, permite reabrir ao subir uma distância mínima.
      if (collapsed && delta < -threshold && travelledUpSincePeak >= resolvedExpandTravel) {
        setCollapsed(false);
        collapsedPeakYRef.current = 0;
      }
      if (delta <= 0) setDirection('up');
      return;
    }

    if (absDelta < threshold) return;

    if (delta > 0) {
      setDirection('down');
      if (y > collapseOffset) {
        if (!collapsed) collapsedPeakYRef.current = y;
        setCollapsed(true);
      }
      return;
    }

    setDirection('up');
    if (travelledUpSincePeak >= resolvedExpandTravel || y <= resolvedExpandOffset) {
      setCollapsed(false);
      collapsedPeakYRef.current = 0;
    }
  }, [threshold, topOffset, collapseOffset, minOverflow, collapseViewportGain, expandOffset, expandTravel, collapsed]);

  const expand = useCallback(() => {
    setCollapsed(false);
    collapsedPeakYRef.current = 0;
  }, []);

  const reset = useCallback(() => {
    setCollapsed(false);
    setDirection('up');
    lastYRef.current = 0;
    collapsedPeakYRef.current = 0;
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

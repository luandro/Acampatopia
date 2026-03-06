import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Nav from './Nav.jsx';
import SyncIndicator from '../ui/SyncIndicator.jsx';
import s from './AppShell.module.css';

function parseTransitionValueToMs(value) {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  if (trimmed.endsWith('ms')) {
    const ms = Number.parseFloat(trimmed.slice(0, -2));
    return Number.isFinite(ms) ? ms : 0;
  }
  if (trimmed.endsWith('s')) {
    const sec = Number.parseFloat(trimmed.slice(0, -1));
    return Number.isFinite(sec) ? sec * 1000 : 0;
  }
  return 0;
}

function resolveHideDelayMs(node) {
  if (!node || typeof window === 'undefined') return 0;
  const style = window.getComputedStyle(node);
  const durations = style.transitionDuration.split(',').map(parseTransitionValueToMs);
  const delays = style.transitionDelay.split(',').map(parseTransitionValueToMs);
  const count = Math.max(durations.length, delays.length);
  let maxMs = 0;
  for (let i = 0; i < count; i += 1) {
    const duration = durations[i] ?? durations[durations.length - 1] ?? 0;
    const delay = delays[i] ?? delays[delays.length - 1] ?? 0;
    maxMs = Math.max(maxMs, duration + delay);
  }
  return Math.ceil(maxMs);
}

export default function AppShell() {
  const location = useLocation();
  const [navHidden, setNavHidden] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const hideTimerRef = useRef(null);
  const navSlotRef = useRef(null);

  const clearHideTimer = useCallback(() => {
    if (!hideTimerRef.current) return;
    window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = null;
  }, []);

  const setShellNavHidden = useCallback((hidden) => {
    clearHideTimer();
    if (!hidden) {
      // Expand slot before animating nav back in.
      setNavCollapsed(false);
      setNavHidden(false);
      return;
    }

    // Slide nav out first; collapse layout only after animation ends.
    setNavHidden(true);
    const hideDelayMs = resolveHideDelayMs(navSlotRef.current);
    if (hideDelayMs <= 0) {
      setNavCollapsed(true);
      return;
    }
    hideTimerRef.current = window.setTimeout(() => {
      setNavCollapsed(true);
      hideTimerRef.current = null;
    }, hideDelayMs);
  }, [clearHideTimer]);

  useEffect(() => {
    setShellNavHidden(false);
  }, [location.pathname, setShellNavHidden]);

  useEffect(() => () => clearHideTimer(), [clearHideTimer]);

  const outletContext = useMemo(() => ({ setNavHidden: setShellNavHidden }), [setShellNavHidden]);

  return (
    <div className={s.shell}>
      <div className={s.syncBar}>
        <SyncIndicator />
      </div>
      <div className={s.content}>
        <Outlet context={outletContext} />
      </div>
      <div ref={navSlotRef} className={`${s.navSlot} ${navHidden ? s.navSlotHidden : ''} ${navCollapsed ? s.navSlotCollapsed : ''}`}>
        <Nav />
      </div>
    </div>
  );
}

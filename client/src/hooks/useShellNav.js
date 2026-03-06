import { useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';

export function useNavHiddenOnScroll(collapsed) {
  const shellContext = useOutletContext();
  const setNavHidden = shellContext?.setNavHidden;

  useEffect(() => {
    setNavHidden?.(collapsed);
  }, [collapsed, setNavHidden]);

  useEffect(() => () => {
    setNavHidden?.(false);
  }, [setNavHidden]);

  return { setNavHidden };
}

export function useNavAlwaysHidden() {
  const shellContext = useOutletContext();
  const setNavHidden = shellContext?.setNavHidden;

  useEffect(() => {
    setNavHidden?.(true);
    return () => setNavHidden?.(false);
  }, [setNavHidden]);
}
